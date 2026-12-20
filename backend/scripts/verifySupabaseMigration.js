import dotenv from "dotenv"
import mongoose from "mongoose"
import pg from "pg"
import {
  getSupabaseTlsOptions,
  normalizeSupabaseDatabaseUrl,
} from "../utils/supabaseDatabase.js"

dotenv.config()

const { Client } = pg
const idMappings = [
  ["users", "app_users"],
  ["teaminvitations", "team_invitations"],
  ["permissionaudits", "permission_audits"],
  ["posts", "posts"],
  ["courses", "courses"],
  ["enrollments", "enrollments"],
  ["services", "services"],
  ["servicecatalogsettings", "service_catalog_settings"],
]

const normalizeRole = (value) => {
  if (value === "owner") return "owner"
  if (value === "editor" || value === "admin") return "editor"
  return "viewer"
}

let mongo
let pgClient

try {
  const mongoUri = process.env.MONGODB_URI
  const mongoUrl = new URL(mongoUri || "")
  if (!["localhost", "127.0.0.1", "::1"].includes(mongoUrl.hostname)) {
    throw new Error("Verification refuses to read a non-local MongoDB source")
  }
  mongo = await mongoose.createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 }).asPromise()
  pgClient = new Client({
    connectionString: normalizeSupabaseDatabaseUrl(process.env.SUPABASE_DB_URL),
    ssl: await getSupabaseTlsOptions(),
  })
  await pgClient.connect()

  const tables = []
  let allSourceRowsPresent = true
  let allTableCountsMatch = true
  const sourceIdsByCollection = new Map()

  for (const [collectionName, tableName] of idMappings) {
    const documents = await mongo.db.collection(collectionName).find({}, { projection: { _id: 1 } }).toArray()
    const ids = documents.map(({ _id }) => String(_id))
    sourceIdsByCollection.set(collectionName, ids)

    const [destinationIds, destinationCount] = await Promise.all([
      pgClient.query(`select mongo_id from ${tableName} where mongo_id = any($1::text[])`, [ids]),
      pgClient.query(`select count(*)::int as count from ${tableName}`),
    ])
    const found = new Set(destinationIds.rows.map(({ mongo_id }) => mongo_id))
    const missingMongoIds = ids.filter((id) => !found.has(id))
    const count = destinationCount.rows[0].count
    const additionalDestinationRows = count - destinationIds.rows.length
    if (missingMongoIds.length || additionalDestinationRows) allSourceRowsPresent = false
    if (documents.length !== count) allTableCountsMatch = false
    tables.push({
      mongoCollection: collectionName,
      postgresTable: tableName,
      sourceCount: documents.length,
      destinationCount: count,
      sourceRecordsPresent: destinationIds.rows.length,
      missingMongoIds,
      additionalDestinationRows,
    })
  }

  const policies = await mongo.db.collection("teamrolepolicies").find({}).toArray()
  sourceIdsByCollection.set("teamrolepolicies", policies.map(({ _id }) => String(_id)))
  const expectedPolicyRoles = policies
    .map(({ role }) => normalizeRole(role))
    .filter((role) => role !== "owner")
  const actualPolicies = await pgClient.query("select role from role_policies")
  const actualPolicyRoles = actualPolicies.rows.map(({ role }) => role).sort()
  const policyRolesMatch = JSON.stringify(expectedPolicyRoles.slice().sort()) === JSON.stringify(actualPolicyRoles)
  const policyCount = await pgClient.query("select count(*)::int as count from role_policies")
  tables.push({
    mongoCollection: "teamrolepolicies",
    postgresTable: "role_policies",
    sourceCount: policies.length,
    destinationCount: policyCount.rows[0].count,
    sourceRecordsPresent: expectedPolicyRoles.filter((role) => actualPolicyRoles.includes(role)).length,
    missingRoles: expectedPolicyRoles.filter((role) => !actualPolicyRoles.includes(role)),
    additionalDestinationRows: actualPolicyRoles.filter((role) => !expectedPolicyRoles.includes(role)).length,
  })
  if (!policyRolesMatch) allSourceRowsPresent = false
  if (policies.length !== policyCount.rows[0].count) allTableCountsMatch = false

  const sourceArchiveCount = [...sourceIdsByCollection.values()].reduce((total, ids) => total + ids.length, 0)
  const archiveCounts = await pgClient.query(
    "select collection_name, count(*)::int as count from mongo_source_documents group by collection_name",
  )
  const archiveCountsByCollection = new Map(
    archiveCounts.rows.map(({ collection_name, count }) => [collection_name, count]),
  )
  const missingArchivedDocuments = []
  for (const [collectionName, ids] of sourceIdsByCollection) {
    const archived = await pgClient.query(
      `select mongo_id from mongo_source_documents
       where collection_name=$1 and mongo_id = any($2::text[])`,
      [collectionName, ids],
    )
    const found = new Set(archived.rows.map(({ mongo_id }) => mongo_id))
    for (const id of ids) {
      if (!found.has(id)) missingArchivedDocuments.push({ collection: collectionName, mongoId: id })
    }
  }
  const destinationArchiveCount = [...archiveCountsByCollection.values()].reduce((total, count) => total + count, 0)
  const archiveMatches = sourceArchiveCount === destinationArchiveCount && missingArchivedDocuments.length === 0

  const sourceUsers = await mongo.db.collection("users").find({}).toArray()
  const sourceUserIds = sourceUsers.map(({ _id }) => String(_id))
  const destinationUsers = await pgClient.query(
    `select mongo_id, username, email, role, is_active, password_hash, firebase_uid, auth_user_id
     from app_users where mongo_id = any($1::text[])`,
    [sourceUserIds],
  )
  const userById = new Map(destinationUsers.rows.map((user) => [user.mongo_id, user]))
  const mismatchedUserIds = sourceUsers.flatMap((source) => {
    const destination = userById.get(String(source._id))
    if (!destination) return []
    const matches = destination.username === source.username
      && destination.email === String(source.email)
      && destination.role === normalizeRole(source.role)
      && destination.is_active === (source.isActive !== false)
      && destination.password_hash === (source.password || "")
      && (destination.firebase_uid || null) === (source.firebaseUid || null)
    return matches ? [] : [String(source._id)]
  })
  const unlinkedAuthUsers = destinationUsers.rows
    .filter((user) => !user.auth_user_id)
    .map((user) => user.mongo_id)
  const sourceRoleCounts = Object.fromEntries(
    [...new Set(sourceUsers.map(({ role }) => normalizeRole(role)))].sort().map((role) => [
      role,
      sourceUsers.filter((user) => normalizeRole(user.role) === role).length,
    ]),
  )
  const destinationRoleCountsResult = await pgClient.query(
    `select role, count(*)::int as count from app_users
     where mongo_id = any($1::text[]) group by role order by role`,
    [sourceUserIds],
  )
  const destinationRoleCounts = Object.fromEntries(
    destinationRoleCountsResult.rows.map(({ role, count }) => [role, count]),
  )
  const rolesMatch = JSON.stringify(sourceRoleCounts) === JSON.stringify(destinationRoleCounts)

  const courses = await mongo.db.collection("courses").find({}).toArray()
  const embeddedExpectations = [
    ["course_lessons", courses.flatMap((course) => (course.lessons || []).map((lesson) => String(lesson._id)))],
    ["course_quizzes", courses.flatMap((course) => (course.quizzes || []).map((quiz) => String(quiz._id)))],
    ["quiz_questions", courses.flatMap((course) => (course.quizzes || []).flatMap(
      (quiz) => (quiz.questions || []).map((question) => String(question._id)),
    ))],
  ]
  const embedded = []
  let embeddedRowsPresent = true
  for (const [tableName, ids] of embeddedExpectations) {
    const [presentResult, countResult] = await Promise.all([
      pgClient.query(`select mongo_id from ${tableName} where mongo_id = any($1::text[])`, [ids]),
      pgClient.query(`select count(*)::int as count from ${tableName}`),
    ])
    const present = new Set(presentResult.rows.map(({ mongo_id }) => mongo_id))
    const missingMongoIds = ids.filter((id) => !present.has(id))
    const count = countResult.rows[0].count
    const additionalDestinationRows = count - presentResult.rows.length
    if (missingMongoIds.length || additionalDestinationRows) embeddedRowsPresent = false
    embedded.push({
      postgresTable: tableName,
      sourceCount: ids.length,
      destinationCount: count,
      missingMongoIds,
      additionalDestinationRows,
    })
  }

  const orphanResult = await pgClient.query(`
    select
      (select count(*)::int from posts p left join app_users u on u.mongo_id=p.author_mongo_id where u.mongo_id is null) as post_authors,
      (select count(*)::int from enrollments e left join app_users u on u.mongo_id=e.user_mongo_id left join courses c on c.mongo_id=e.course_mongo_id where u.mongo_id is null or c.mongo_id is null) as enrollment_references,
      (select count(*)::int from team_invitations i left join app_users u on u.mongo_id=i.created_by_mongo_id where u.mongo_id is null) as invitation_creators,
      (select count(*)::int from permission_audits a left join app_users u on u.mongo_id=a.actor_mongo_id where u.mongo_id is null) as audit_actors
  `)
  const orphanReferences = orphanResult.rows[0]
  const relationshipsMatch = Object.values(orphanReferences).every((count) => count === 0)
  const authLinked = destinationUsers.rows.length - unlinkedAuthUsers.length

  const ok = allSourceRowsPresent
    && allTableCountsMatch
    && archiveMatches
    && mismatchedUserIds.length === 0
    && rolesMatch
    && embeddedRowsPresent
    && relationshipsMatch
    && unlinkedAuthUsers.length === 0

  const report = {
    ok,
    tables,
    sourceDocumentArchive: {
      sourceCount: sourceArchiveCount,
      destinationCount: destinationArchiveCount,
      missingDocuments: missingArchivedDocuments,
      matches: archiveMatches,
    },
    users: {
      sourceCount: sourceUsers.length,
      destinationCount: destinationUsers.rows.length,
      sourceRoleCounts,
      destinationRoleCounts,
      rolesMatch,
      criticalFieldsMatch: mismatchedUserIds.length === 0,
      mismatchedMongoIds: mismatchedUserIds,
      authUsersLinked: authLinked,
      unlinkedAuthMongoIds: unlinkedAuthUsers,
    },
    embeddedRecords: embedded,
    orphanReferences,
  }
  console.log(JSON.stringify(report))
  if (!ok) process.exitCode = 2
} catch (error) {
  console.error(JSON.stringify({ ok: false, errorType: error.name || "VerificationError", errorCode: error.code || null }))
  process.exitCode = 1
} finally {
  await pgClient?.end().catch(() => {})
  await mongo?.close()
}
