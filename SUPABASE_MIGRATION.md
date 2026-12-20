# MongoDB to Supabase migration

## Current status

The MongoDB source remains active. The verified source backup is:

`C:\Users\Iprow\AppData\Local\BrahimBlog\migration-backups\20261214-140105\mongodb-full.archive.gz`

The backup restored successfully into an isolated MongoDB instance. All 9 collections, 38 documents, and 25 indexes matched the source.

The current application still uses Mongoose for its runtime API. Do not cut over or remove MongoDB until the PostgreSQL data and authentication have been verified, the backend has been migrated, all application flows have been tested, and the owner explicitly approves cutover.

## Source collections

The source inventory found `users`, `posts`, `courses`, `enrollments`, `services`, `teamrolepolicies`, `teaminvitations`, `permissionaudits`, and `servicecatalogsettings`. The snapshot contained 1 owner and 5 viewers. Existing Mongoose password values are bcrypt hashes created with `bcryptjs`; the migration preserves those hashes and never handles plaintext passwords.

## Secure database connection

Keep all Supabase keys in the ignored root `.env`. Never use a `VITE_` prefix for the service-role key. The PostgreSQL URL must be copied from the Supabase Dashboard's **Connect** dialog. Reserved password characters such as `&`, `#`, `?`, and spaces must be percent-encoded.

For certificate-verified TLS, download the database CA certificate from **Database Settings → SSL Configuration**. Save it outside the repository and set `SUPABASE_CA_CERT` to its local path. Migration scripts reject untrusted certificates; do not disable certificate verification.

## Migration steps

Only continue when the verified MongoDB backup exists and the Supabase database connection succeeds with certificate validation:

1. `npm run schema:supabase` applies the SQL files transactionally and refuses to reuse untracked application tables.
2. `npm run migrate:supabase` copies the MongoDB collections to PostgreSQL in one transaction. Existing rows are not overwritten or deleted. Conflicts stop the migration.
3. `npm run migrate:supabase-auth` imports users through the server-side Supabase Auth Admin API, reusing supported bcrypt hashes and stable UUID mappings. It does not assign application roles to Auth claims.
4. `npm run verify:supabase` checks source IDs and counts, source-document archives, user hashes/roles, embedded course records, and key foreign-key relationships.

The application still needs its controllers and authorization middleware migrated to PostgreSQL/Supabase before cutover. Configure and test Supabase Google OAuth and the existing Firebase-linked accounts before changing login. The scripts do not switch production traffic.

## Rollback

Until approved cutover, MongoDB remains the source of truth. If destination checks fail, stop the migration and inspect the error/report; do not delete the MongoDB database or overwrite destination records. The verified BSON archive can be restored to an isolated MongoDB instance for recovery testing, never over the source database.
