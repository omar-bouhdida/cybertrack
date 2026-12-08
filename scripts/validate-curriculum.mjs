import { createServer } from 'vite'

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
})

try {
  const [{ developmentMissions }, { learningPhases }, { curriculumSlots }, validator] =
    await Promise.all([
      server.ssrLoadModule('/src/features/learning/data/developmentMissions.ts'),
      server.ssrLoadModule('/src/features/learning/data/learningPhases.ts'),
      server.ssrLoadModule('/src/features/learning/utils/schedule.ts'),
      server.ssrLoadModule('/src/features/learning/utils/validateCurriculum.ts'),
    ])
  const errors = validator.validateCurriculum(
    learningPhases,
    developmentMissions,
    curriculumSlots,
  )

  if (errors.length > 0) {
    console.error(`Curriculum validation failed with ${errors.length} issue(s):`)
    errors.forEach((error) => console.error(`- ${error}`))
    process.exitCode = 1
  } else {
    const distribution = learningPhases
      .map((phase) => {
        const count = developmentMissions.filter(
          (mission) => mission.phaseId === phase.id,
        ).length
        return `${phase.month} ${phase.year}: ${count}`
      })
      .join('\n')
    console.log(`Validated ${developmentMissions.length} missions across ${curriculumSlots.length} schedule slots.`)
    console.log(distribution)
  }
} finally {
  await server.close()
}
