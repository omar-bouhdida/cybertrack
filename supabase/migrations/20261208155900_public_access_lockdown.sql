grant usage on schema public to anon, authenticated;
revoke create on schema public from public, anon, authenticated;

do $$
begin
  if exists (
    select 1
    from pg_catalog.pg_default_acl as defaults
    cross join lateral pg_catalog.aclexplode(defaults.defaclacl) as acl
    where defaults.defaclrole = (
        select migration_role.oid
          from pg_catalog.pg_roles as migration_role
          where migration_role.rolname = current_user
      )
      and defaults.defaclnamespace = 0
      and defaults.defaclobjtype = 'r'
      and (
        acl.grantee = 0
        or acl.grantee in (
          select client_role.oid
          from pg_catalog.pg_roles as client_role
          where client_role.rolname in ('anon', 'authenticated')
        )
      )
  ) then
    raise exception
      'Global default table privileges for PUBLIC, anon, or authenticated override the public-schema lockdown. Reconcile them before creating CYBERTRACK tables.';
  end if;
end;
$$;

alter default privileges in schema public
  revoke all privileges on tables from public, anon, authenticated;
