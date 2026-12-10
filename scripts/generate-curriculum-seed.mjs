import { access, mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outputArgument =
  process.argv[2] ??
  'supabase/migrations/20261208162000_seed_curriculum.sql'
const outputPath = resolve(projectRoot, outputArgument)

if (!outputPath.startsWith(`${projectRoot}${sep}`)) {
  throw new Error('The seed migration output must stay inside the project.')
}

try {
  await access(outputPath)
  throw new Error(
    `Refusing to overwrite ${relative(projectRoot, outputPath)}. Supply a new migration path.`,
  )
} catch (error) {
  if (error instanceof Error && !('code' in error && error.code === 'ENOENT')) {
    throw error
  }
}

function quote(value) {
  if (value === null || value === undefined) return 'NULL'
  return `'${String(value).replaceAll("'", "''")}'`
}

function seedStatements(table, columns, rows, conflictColumns) {
  if (rows.length === 0) return null

  const values = rows
    .map(
      (row) =>
        `  (${row.map(quote).join(', ')})`,
    )
    .join(',\n')

  const stagingTable = `cybertrack_seed_${table}`
  const columnList = columns.join(', ')
  const conflictMatch = conflictColumns
    .map((column) => `existing.${column} = incoming.${column}`)
    .join('\n      and ')
  const existingRow = columns.map((column) => `existing.${column}`).join(', ')
  const incomingRow = columns.map((column) => `incoming.${column}`).join(', ')
  const conflictKey = conflictColumns
    .map((column) => `'${column}', incoming.${column}`)
    .join(', ')

  return {
    stage: [
      `drop table if exists pg_temp.${stagingTable};`,
      `create temporary table ${stagingTable} as`,
      `select ${columnList} from public.${table} with no data;`,
      '',
      `insert into pg_temp.${stagingTable} (${columnList})`,
      'values',
      `${values}`,
      ';',
      '',
    ].join('\n'),
    conflictCheck: [
      `  select pg_catalog.jsonb_build_object(${conflictKey})::text`,
      '  into conflicting_key',
      `  from pg_temp.${stagingTable} as incoming`,
      `  join public.${table} as existing`,
      `    on ${conflictMatch}`,
      `  where row(${existingRow}) is distinct from row(${incomingRow})`,
      '  limit 1;',
      '',
      '  if found then',
      `    raise exception 'Curriculum seed conflict in public.${table} for key %; existing content was not overwritten.', conflicting_key`,
      "      using errcode = '23514';",
      '  end if;',
      '',
    ].join('\n'),
    insert: [
      `insert into public.${table} (${columnList})`,
      `select ${columnList} from pg_temp.${stagingTable}`,
      `on conflict (${conflictColumns.join(', ')}) do nothing;`,
      `drop table pg_temp.${stagingTable};`,
      '',
    ].join('\n'),
  }
}

function monthBounds(slots) {
  const [yearText, monthText] = slots[0].scheduledDate.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const monthStart = `${yearText}-${monthText}-01`
  const monthEnd = new Date(Date.UTC(year, month, 0))
    .toISOString()
    .slice(0, 10)

  return { monthStart, monthEnd }
}

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
})

try {
  const [
    { developmentMissions },
    { learningPhases },
    { curriculumSlots },
    { validateCurriculum },
  ] = await Promise.all([
    server.ssrLoadModule('/src/features/learning/data/developmentMissions.ts'),
    server.ssrLoadModule('/src/features/learning/data/learningPhases.ts'),
    server.ssrLoadModule('/src/features/learning/utils/schedule.ts'),
    server.ssrLoadModule('/src/features/learning/utils/validateCurriculum.ts'),
  ])
  const errors = validateCurriculum(
    learningPhases,
    developmentMissions,
    curriculumSlots,
  )

  if (errors.length > 0) {
    throw new Error(
      `Cannot export an invalid curriculum:\n${errors.map((error) => `- ${error}`).join('\n')}`,
    )
  }

  const slotsByPhase = new Map()
  const slotsByMission = new Map()
  for (const slot of curriculumSlots) {
    const phaseSlots = slotsByPhase.get(slot.phaseId) ?? []
    phaseSlots.push(slot)
    slotsByPhase.set(slot.phaseId, phaseSlots)
    slotsByMission.set(slot.missionId, slot)
  }

  const phaseRows = learningPhases.map((phase) => {
    const { monthStart, monthEnd } = monthBounds(slotsByPhase.get(phase.id))
    return [
      phase.id,
      phase.title,
      phase.description,
      phase.order,
      monthStart,
      monthEnd,
      phase.scheduledMissionCount,
      'published',
    ]
  })

  const phaseContentRows = []
  const phaseResourceRows = []
  for (const phase of learningPhases) {
    const lists = [
      ['learning_objective', phase.learningObjectives],
      ['technical_subject', phase.technicalSubjects],
      ['required_tool', phase.requiredTools],
      ['practical_exercise', phase.practicalExercises],
      ['associated_project', phase.associatedProjects],
      ['monthly_deliverable', phase.monthlyDeliverables],
      ['completion_criterion', phase.completionCriteria],
    ]
    for (const [contentType, items] of lists) {
      items.forEach((content, index) => {
        phaseContentRows.push([
          phase.id,
          contentType,
          index + 1,
          content,
        ])
      })
    }

    phase.tryHackMeResources.forEach((resource, index) => {
      phaseResourceRows.push([
        phase.id,
        resource.label,
        'other',
        resource.url,
        null,
        index + 1,
      ])
    })
  }

  const missionRows = developmentMissions.map((mission) => {
    const slot = slotsByMission.get(mission.id)
    if (!slot) throw new Error(`Mission ${mission.id} has no schedule slot.`)
    return [
      mission.id,
      mission.phaseId,
      mission.dayNumber,
      mission.title,
      mission.objective,
      mission.difficulty,
      mission.estimatedDurationMinutes,
      slot.scheduledDate,
      mission.domain,
      mission.environmentSetup,
      mission.starterData ?? null,
      'published',
    ]
  })

  const missionContentRows = []
  const taskRows = []
  const missionResourceRows = []
  for (const mission of developmentMissions) {
    const lists = [
      ['prerequisite', mission.prerequisites],
      ['tool', mission.tools],
      ['instruction', mission.instructions],
      ['validation_step', mission.validationSteps],
      ['expected_result', mission.expectedResults],
      ['security_concept', mission.securityConcepts],
      ['deliverable', mission.deliverables],
      [
        'documentation_requirement',
        mission.documentationRequirements,
      ],
    ]
    for (const [contentType, items] of lists) {
      items.forEach((content, index) => {
        missionContentRows.push([
          mission.id,
          contentType,
          index + 1,
          content,
        ])
      })
    }

    mission.practicalTasks.forEach((task, index) => {
      taskRows.push([task.id, mission.id, index + 1, task.title])
    })
    mission.resourceLinks.forEach((resource, index) => {
      missionResourceRows.push([
        mission.id,
        resource.label,
        'other',
        resource.url,
        null,
        index + 1,
      ])
    })
  }

  const seedBlocks = [
    seedStatements(
      'learning_phases',
      [
        'id',
        'title',
        'description',
        'phase_number',
        'start_date',
        'end_date',
        'scheduled_mission_count',
        'publication_state',
      ],
      phaseRows,
      ['id'],
    ),
    seedStatements(
      'phase_content_items',
      ['phase_id', 'content_type', 'position', 'content'],
      phaseContentRows,
      ['phase_id', 'content_type', 'position'],
    ),
    seedStatements(
      'phase_resources',
      ['phase_id', 'title', 'resource_type', 'url', 'description', 'position'],
      phaseResourceRows,
      ['phase_id', 'position'],
    ),
    seedStatements(
      'missions',
      [
        'id',
        'phase_id',
        'day_number',
        'title',
        'description',
        'difficulty',
        'estimated_duration',
        'scheduled_date',
        'category',
        'environment_setup',
        'starter_data',
        'publication_state',
      ],
      missionRows,
      ['id'],
    ),
    seedStatements(
      'mission_content_items',
      ['mission_id', 'content_type', 'position', 'content'],
      missionContentRows,
      ['mission_id', 'content_type', 'position'],
    ),
    seedStatements(
      'mission_tasks',
      ['id', 'mission_id', 'position', 'title'],
      taskRows,
      ['id'],
    ),
    seedStatements(
      'mission_resources',
      ['mission_id', 'title', 'resource_type', 'url', 'description', 'position'],
      missionResourceRows,
      ['mission_id', 'position'],
    ),
  ].filter(Boolean)

  const statements = [
    '-- Generated from the typed curriculum; do not edit by hand.',
    '-- Source: src/features/learning/data/learningPhases.ts and',
    '-- src/features/learning/data/developmentMissions.ts.',
    '-- Identical rows are skipped; conflicting existing content raises an error.',
    '',
    ...seedBlocks.map((block) => block.stage),
    'do $$',
    'declare',
    '  conflicting_key text;',
    'begin',
    ...seedBlocks.map((block) => block.conflictCheck),
    'end;',
    '$$;',
    '',
    ...seedBlocks.map((block) => block.insert),
  ]

  const output = `${statements.join('\n')}\n`
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, output, { encoding: 'utf8', flag: 'wx' })
  console.log(
    `Generated ${relative(projectRoot, outputPath)} with ${missionRows.length} missions, ${phaseContentRows.length} phase content rows, and ${missionContentRows.length} mission content rows.`,
  )
} finally {
  await server.close()
}
