import dotenv from "dotenv"
import mongoose from "mongoose"
import pg from "pg"

dotenv.config()

const { Client } = pg
const mongo = await mongoose.createConnection(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 }).asPromise()
const pgClient = new Client({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
})

const mappings = [
  ["users", "app_users"],
  ["teamrolepolicies", "role_policies"],
  ["teaminvitations", "team_invitations"],
  ["permissionaudits", "permission_audits"],
  ["posts", "posts"],
  ["courses", "courses"],
  ["enrollments", "enrollments"],
  ["services", "services"],
  ["servicecatalogsettings", "service_catalog_settings"],
]

try {
  await pgClient.connect()
  const report = []
  let mismatch = false
  for (const [mongoName, pgName] of mappings) {
    const sourceCount = await mongo.db.collection(mongoName).countDocuments({})
    const result = await pgClient.query(`select count(*)::int as count from ${pgName}`)
    const destinationCount = result.rows[0].count
    if (sourceCount !== destinationCount) mismatch = true
    report.push({ mongoCollection: mongoName, postgresTable: pgName, sourceCount, destinationCount })
  }

  const ownerResult = await pgClient.query("select count(*)::int as count from app_users where role='owner'")
  const userResult = await pgClient.query("select count(*)::int as count from app_users")
  console.log(JSON.stringify({
    ok: !mismatch,
    tables: report,
    preservedUsers: userResult.rows[0].count,
    preservedOwners: ownerResult.rows[0].count,
  }))
  if (mismatch) process.exitCode = 2
} catch (error) {
  console.error(JSON.stringify({ ok: false, errorType: error.name || "VerificationError" }))
  process.exitCode = 1
} finally {
  await pgClient.end().catch(() => {})
  await mongo.close()
}
