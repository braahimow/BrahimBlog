import { createHash } from "node:crypto"
import dotenv from "dotenv"
import mongoose from "mongoose"
import pg from "pg"
import { createClient } from "@supabase/supabase-js"
import {
  getSupabaseTlsOptions,
  normalizeSupabaseDatabaseUrl,
} from "../utils/supabaseDatabase.js"

dotenv.config()

const mongoUri = process.env.MONGODB_URI
const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!mongoUri) throw new Error("MONGODB_URI is required")
if (!supabaseUrl) throw new Error("SUPABASE_URL is required")
if (!serviceRoleKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required")

let parsedSupabaseUrl
try {
  parsedSupabaseUrl = new URL(supabaseUrl)
} catch {
  throw new Error("SUPABASE_URL is malformed")
}
if (parsedSupabaseUrl.protocol !== "https:" || !parsedSupabaseUrl.hostname.endsWith(".supabase.co")) {
  throw new Error("SUPABASE_URL must be an HTTPS Supabase project URL")
}

const sourceUrl = new URL(mongoUri)
if (!["localhost", "127.0.0.1", "::1"].includes(sourceUrl.hostname)) {
  throw new Error("This migration script refuses to run against a non-local MongoDB source")
}

const namespace = Buffer.from("7b3d2c4a6f1e5b90a3c8d2e7f4a1b605", "hex")
const supabaseAuthId = (mongoId) => {
  const digest = createHash("sha1")
    .update(namespace)
    .update(String(mongoId))
    .digest()
  digest[6] = (digest[6] & 0x0f) | 0x50
  digest[8] = (digest[8] & 0x3f) | 0x80
  const hex = digest.subarray(0, 16).toString("hex")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/
const { Client } = pg
const databaseUrl = normalizeSupabaseDatabaseUrl(process.env.SUPABASE_DB_URL)
const mongo = await mongoose.createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 }).asPromise()
const pgClient = new Client({
  connectionString: databaseUrl,
  ssl: await getSupabaseTlsOptions(),
})
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

try {
  await pgClient.connect()
  const users = await mongo.db.collection("users").find({}).toArray()
  for (const user of users) {
    if (user.password && !bcryptHashPattern.test(user.password)) {
      throw new Error("A source account has an unsupported password hash; no Supabase Auth users were created")
    }
  }

  const mongoIds = users.map((user) => String(user._id))
  const migratedRows = await pgClient.query(
    "select mongo_id, auth_user_id from app_users where mongo_id = any($1::text[])",
    [mongoIds],
  )
  const rowByMongoId = new Map(migratedRows.rows.map((row) => [row.mongo_id, row]))
  if (rowByMongoId.size !== users.length) {
    throw new Error("Relational user rows are incomplete; migrate application data before Supabase Auth")
  }

  for (const user of users) {
    const mongoId = String(user._id)
    const id = supabaseAuthId(mongoId)
    const row = rowByMongoId.get(mongoId)
    if (row.auth_user_id && row.auth_user_id !== id) {
      throw new Error("A relational user is already linked to a different Supabase Auth ID; no account was changed")
    }

    const { data: existingResult, error: lookupError } = await supabase.auth.admin.getUserById(id)
    if (lookupError && lookupError.status !== 404) {
      throw new Error(`Supabase Auth account lookup failed (${lookupError.status || "unknown status"})`)
    }
    let authUser = existingResult?.user

    if (authUser) {
      if (authUser.app_metadata?.migration_source !== "mongodb"
        || authUser.app_metadata?.mongo_user_id !== mongoId
        || authUser.email?.toLowerCase() !== String(user.email).toLowerCase()) {
        throw new Error("A destination Auth user conflicts with this source account; refusing to overwrite it")
      }
    } else {
      const attributes = {
        id,
        email: String(user.email).toLowerCase(),
        email_confirm: true,
        user_metadata: {
          full_name: user.fullName,
          username: user.username,
        },
        app_metadata: {
          migration_source: "mongodb",
          mongo_user_id: mongoId,
        },
      }
      if (user.password) attributes.password_hash = user.password
      const { data, error } = await supabase.auth.admin.createUser(attributes)
      if (error || !data?.user) {
        throw new Error(`Unable to create a Supabase Auth account (${error?.status || "unknown status"})`)
      }
      authUser = data.user
    }

    const linked = await pgClient.query(
      "update app_users set auth_user_id=$1 where mongo_id=$2 and (auth_user_id is null or auth_user_id=$1)",
      [id, mongoId],
    )
    if (linked.rowCount !== 1) {
      throw new Error("Could not link a migrated Auth account to its relational user record")
    }
  }

  console.log(JSON.stringify({
    ok: true,
    sourceUsers: users.length,
    authUsersLinked: users.length,
    passwordHashesImported: users.filter((user) => Boolean(user.password)).length,
    passwordlessAccountsPreserved: users.filter((user) => !user.password).length,
    authProvider: "supabase",
    rolesStoredOnlyInApplicationDatabase: true,
  }))
} catch (error) {
  console.error(JSON.stringify({ ok: false, errorType: error.name || "AuthMigrationError", message: error.message }))
  process.exitCode = 1
} finally {
  await pgClient.end().catch(() => {})
  await mongo.close()
}
