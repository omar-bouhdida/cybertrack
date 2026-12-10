# CYBERTRACK authentication

The browser uses `@supabase/supabase-js` with `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY`. The client is created once and accepts only loopback
local Supabase URLs. It rejects a JWT containing the `service_role` claim.

Configure `.env.local`, which is ignored by Git:

```text
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<local anon or publishable key>
```

Do not copy the service-role key into browser environment variables.

## Authentication flows

- Registration uses Supabase Auth and the existing `profiles` trigger.
- Login restores and refreshes the Auth session.
- Logout clears the browser session.
- Protected application routes wait for session restoration before rendering.
- Password recovery sends a reset link back to `/reset-password`.
- Password updates use `updateUser`; password recovery sessions are not
  accepted outside the dedicated reset route.

## Profiles

The Auth trigger creates `profiles.id = auth.users.id` after registration.
Frontend code does not insert a duplicate profile. The profile repository
fetches and updates only the row matching the authenticated user ID. Database
RLS provides the authorization boundary.

The Settings page supports username, full name, and avatar URL updates.
Username and full-name validation match the existing database constraints.

## Security

- Frontend requests use the public anon/publishable key only.
- User-specific tables remain protected by RLS.
- Password reset redirects are restricted to the local application origin.
- Session state is never used as a substitute for database authorization.
- Hosted Supabase projects are not connected or modified by this setup.
