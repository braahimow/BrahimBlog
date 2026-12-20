import dotenv from "dotenv"
import mongoose from "mongoose"
import pg from "pg"
import { readFile } from "node:fs/promises"
import path from "node:path"
import {
  getSupabaseTlsOptions,
  normalizeSupabaseDatabaseUrl,
} from "../utils/supabaseDatabase.js"

dotenv.config()

const { Client } = pg
const migrationFiles = [
  ["001_supabase_migration", "migrations/001_supabase_migration.sql"],
  ["002_supabase_rls", "migrations/002_supabase_rls.sql"],
]
const applicationTables = [
  "app_users",
  "role_policies",
  "team_invitations",
  "permission_audits",
  "posts",
  "courses",
  "course_lessons",
  "course_quizzes",
  "quiz_questions",
  "enrollments",
  "services",
  "service_catalog_settings",
]

const databaseUrl = normalizeSupabaseDatabaseUrl(process.env.SUPABASE_DB_URL)
const client = new Client({
  connectionString: databaseUrl,
  ssl: await getSupabaseTlsOptions(),
})

try {
  await client.connect()
  const existing = await client.query(
    `select table_name from information_schema.tables
     where table_schema='public' and table_type='BASE TABLE'
       and table_name = any($1::text[])`,
    [applicationTables],
  )
  const trackerExists = await client.query(
    `select exists (
      select 1 from information_schema.tables
      where table_schema='public' and table_name='brahimblog_schema_migrations'
    ) as exists`,
  )

  if (existing.rowCount && !trackerExists.rows[0].exists) {
    throw new Error("Target already contains application tables without this migration history; no schema was changed")
  }
  if (existing.rowCount && trackerExists.rows[0].exists) {
    const initialMigrationExists = await client.query(
      "select 1 from public.brahimblog_schema_migrations where name='001_supabase_migration'",
    )
    if (!initialMigrationExists.rowCount) {
      throw new Error("Target contains untracked application tables; no schema was changed")
    }
  }

  await client.query(
    `create table if not exists public.brahimblog_schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )`,
  )

  for (const [name, relativePath] of migrationFiles) {
    const alreadyApplied = await client.query(
      "select 1 from public.brahimblog_schema_migrations where name=$1",
      [name],
    )
    if (alreadyApplied.rowCount) continue

    await client.query("begin")
    try {
      const sql = await readFile(path.resolve(relativePath), "utf8")
      await client.query(sql)
      await client.query(
        "insert into public.brahimblog_schema_migrations(name) values ($1)",
        [name],
      )
      await client.query("commit")
      console.log(JSON.stringify({ migration: name, applied: true }))
    } catch (error) {
      await client.query("rollback").catch(() => {})
      throw error
    }
  }

  console.log(JSON.stringify({ ok: true, schemaReady: true }))
} catch (error) {
  console.error(JSON.stringify({ ok: false, errorType: error.name || "SchemaMigrationError", errorCode: error.code || null, message: error.message }))
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
