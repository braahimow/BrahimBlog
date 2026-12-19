import dotenv from "dotenv"
import mongoose from "mongoose"
import pg from "pg"

dotenv.config()

const { Client } = pg

const mongoUri = process.env.MONGODB_URI
const databaseUrl = process.env.SUPABASE_DB_URL
if (!mongoUri) throw new Error("MONGODB_URI is required")
if (!databaseUrl) throw new Error("SUPABASE_DB_URL is required")

let mongoUrl
try {
  mongoUrl = new URL(mongoUri)
} catch {
  throw new Error("MONGODB_URI is malformed")
}
if (!["localhost", "127.0.0.1", "::1"].includes(mongoUrl.hostname)) {
  throw new Error("This migration script refuses to run against a non-local MongoDB source")
}

let pgUrl
try {
  pgUrl = new URL(databaseUrl)
} catch {
  throw new Error("SUPABASE_DB_URL is malformed")
}
if (!["postgres:", "postgresql:"].includes(pgUrl.protocol) || !pgUrl.hostname || !pgUrl.username || !pgUrl.password) {
  throw new Error("SUPABASE_DB_URL must be a complete PostgreSQL connection URI")
}

const mongo = await mongoose.createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 }).asPromise()
const pgClient = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
})
await pgClient.connect()

const collectionNames = [
  "users",
  "teamrolepolicies",
  "teaminvitations",
  "permissionaudits",
  "posts",
  "courses",
  "enrollments",
  "services",
  "servicecatalogsettings",
]

const stats = Object.fromEntries(collectionNames.map((name) => [name, 0]))
const errors = []

const oid = (value) => value ? String(value) : null
const date = (value) => value ? new Date(value) : null
const json = (value) => JSON.stringify(value ?? {})
const role = (value) => value === "owner" ? "owner" : value === "editor" || value === "admin" ? "editor" : "viewer"

try {
  await pgClient.query("begin")

  const users = await mongo.db.collection("users").find({}).toArray()
  for (const user of users) {
    await pgClient.query(
      `insert into app_users (
        mongo_id, username, full_name, email, profile_image, role, permission_overrides,
        firebase_uid, firebase_custom_claims, password_hash, is_active, last_active_at, created_at, updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      on conflict (mongo_id) do update set
        username=excluded.username, full_name=excluded.full_name, email=excluded.email,
        profile_image=excluded.profile_image, role=excluded.role,
        permission_overrides=excluded.permission_overrides, firebase_uid=excluded.firebase_uid,
        firebase_custom_claims=excluded.firebase_custom_claims, password_hash=excluded.password_hash,
        is_active=excluded.is_active, last_active_at=excluded.last_active_at,
        created_at=excluded.created_at, updated_at=excluded.updated_at`,
      [
        oid(user._id), user.username, user.fullName, String(user.email).toLowerCase(),
        user.profileImage || "", role(user.role),
        JSON.stringify(user.permissionOverrides || []),
        user.firebaseUid || null, JSON.stringify(user.firebaseCustomClaims || []),
        user.password || "", user.isActive !== false, date(user.lastActiveAt),
        date(user.createdAt), date(user.updatedAt),
      ],
    )
  }
  stats.users = users.length

  const rolePolicies = await mongo.db.collection("teamrolepolicies").find({}).toArray()
  for (const policy of rolePolicies) {
    const normalizedRole = role(policy.role)
    if (normalizedRole === "owner") continue
    await pgClient.query(
      `insert into role_policies(role, permissions, created_at, updated_at)
       values ($1,$2,$3,$4)
       on conflict (role) do update set permissions=excluded.permissions, created_at=excluded.created_at, updated_at=excluded.updated_at`,
      [normalizedRole, JSON.stringify(policy.permissions || []), date(policy.createdAt), date(policy.updatedAt)],
    )
  }
  stats.teamrolepolicies = rolePolicies.length

  const invitations = await mongo.db.collection("teaminvitations").find({}).toArray()
  for (const invitation of invitations) {
    await pgClient.query(
      `insert into team_invitations(
        mongo_id,email,token_hash,role,permission_overrides,status,created_by_mongo_id,
        accepted_by_mongo_id,expires_at,accepted_at,revoked_at,created_at,updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      on conflict (mongo_id) do update set
        email=excluded.email, token_hash=excluded.token_hash, role=excluded.role,
        permission_overrides=excluded.permission_overrides, status=excluded.status,
        accepted_by_mongo_id=excluded.accepted_by_mongo_id, expires_at=excluded.expires_at,
        accepted_at=excluded.accepted_at, revoked_at=excluded.revoked_at,
        created_at=excluded.created_at, updated_at=excluded.updated_at`,
      [
        oid(invitation._id), String(invitation.email).toLowerCase(), invitation.tokenHash,
        role(invitation.role), JSON.stringify(invitation.permissionOverrides || []),
        invitation.status || "pending", oid(invitation.createdBy),
        oid(invitation.acceptedBy), date(invitation.expiresAt),
        date(invitation.acceptedAt), date(invitation.revokedAt),
        date(invitation.createdAt), date(invitation.updatedAt),
      ],
    )
  }
  stats.teaminvitations = invitations.length

  const audits = await mongo.db.collection("permissionaudits").find({}).toArray()
  for (const audit of audits) {
    await pgClient.query(
      `insert into permission_audits(mongo_id,actor_mongo_id,target_user_mongo_id,action,details,created_at)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (mongo_id) do update set
        actor_mongo_id=excluded.actor_mongo_id, target_user_mongo_id=excluded.target_user_mongo_id,
        action=excluded.action, details=excluded.details, created_at=excluded.created_at`,
      [oid(audit._id), oid(audit.actor), oid(audit.targetUser), audit.action, json(audit.details), date(audit.createdAt)],
    )
  }
  stats.permissionaudits = audits.length

  const posts = await mongo.db.collection("posts").find({}).toArray()
  for (const post of posts) {
    await pgClient.query(
      `insert into posts(mongo_id,author_mongo_id,title,category,content,image,link,is_published,created_at,updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict (mongo_id) do update set
        author_mongo_id=excluded.author_mongo_id,title=excluded.title,category=excluded.category,
        content=excluded.content,image=excluded.image,link=excluded.link,
        is_published=excluded.is_published,created_at=excluded.created_at,updated_at=excluded.updated_at`,
      [
        oid(post._id), oid(post.author), post.title,
        post.category || "Un=categorized", post.content || null, post.image || null,
        post.link || null, post.isPublished !== false, date(post.createdAt), date(post.updatedAt),
      ],
    )
  }
  stats.posts = posts.length

  const courses = await mongo.db.collection("courses").find({}).toArray()
  for (const course of courses) {
    await pgClient.query(
      `insert into courses(
        mongo_id,title,slug,description,category,category_slug,level,duration,price_usd,
        thumbnail_url,payment_instructions,pricing_confirmed,featured,is_published,enrollment_count,created_at,updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      on conflict (mongo_id) do update set
        title=excluded.title,slug=excluded.slug,description=excluded.description,
        category=excluded.category,category_slug=excluded.category_slug,level=excluded.level,
        duration=excluded.duration,price_usd=excluded.price_usd,thumbnail_url=excluded.thumbnail_url,
        payment_instructions=excluded.payment_instructions,pricing_confirmed=excluded.pricing_confirmed,
        featured=excluded.featured,is_published=excluded.is_published,enrollment_count=excluded.enrollment_count,
        created_at=excluded.created_at,updated_at=excluded.updated_at`,
      [
        oid(course._id), course.title, course.slug, course.description,
        course.category, course.categorySlug || "", course.level, course.duration,
        Number(course.priceUsd || 0), course.thumbnailUrl || "", course.paymentInstructions || "",
        course.pricingConfirmed === true, course.featured === true,
        course.isPublished === true, Number(course.enrollmentCount || 0),
        date(course.createdAt), date(course.updatedAt),
      ],
    )

    await pgClient.query("delete from course_lessons where course_mongo_id=$1", [oid(course._id)])
    for (const [index, lesson] of (course.lessons || []).entries()) {
      await pgClient.query(
        `insert into course_lessons(mongo_id,course_mongo_id,title,content,video_url,sort_order)
         values ($1,$2,$3,$4,$5,$6)
         on conflict (mongo_id) do update set
          title=excluded.title,content=excluded.content,video_url=excluded.video_url,sort_order=excluded.sort_order`,
        [oid(lesson._id), oid(course._id), lesson.title, lesson.content, lesson.videoUrl || "", Number.isInteger(lesson.order) ? lesson.order : index],
      )
    }

    await pgClient.query("delete from course_quizzes where course_mongo_id=$1", [oid(course._id)])
    for (const quiz of course.quizzes || []) {
      await pgClient.query(
        `insert into course_quizzes(mongo_id,course_mongo_id,title)
         values ($1,$2,$3)
         on conflict (mongo_id) do update set title=excluded.title`,
        [oid(quiz._id), oid(course._id), quiz.title],
      )
      for (const [index, question] of (quiz.questions || []).entries()) {
        await pgClient.query(
          `insert into quiz_questions(mongo_id,quiz_mongo_id,prompt,options,correct_option_index,sort_order)
           values ($1,$2,$3,$4,$5,$6)
           on conflict (mongo_id) do update set
            prompt=excluded.prompt,options=excluded.options,
            correct_option_index=excluded.correct_option_index,sort_order=excluded.sort_order`,
          [oid(question._id), oid(quiz._id), question.prompt, JSON.stringify(question.options || []), question.correctOptionIndex, index],
        )
      }
    }
  }
  stats.courses = courses.length

  const enrollments = await mongo.db.collection("enrollments").find({}).toArray()
  for (const enrollment of enrollments) {
    await pgClient.query(
      `insert into enrollments(
        mongo_id,user_mongo_id,course_mongo_id,status,payment_provider,payment_reference,payment_note,
        stripe_checkout_session_id,stripe_payment_intent_id,amount_paid_usd,currency,
        completed_lesson_mongo_ids,quiz_attempts,quiz_results,certificate_id,certificate_issued_at,created_at,updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      on conflict (mongo_id) do update set
        status=excluded.status,payment_provider=excluded.payment_provider,
        payment_reference=excluded.payment_reference,payment_note=excluded.payment_note,
        stripe_checkout_session_id=excluded.stripe_checkout_session_id,
        stripe_payment_intent_id=excluded.stripe_payment_intent_id,
        amount_paid_usd=excluded.amount_paid_usd,currency=excluded.currency,
        completed_lesson_mongo_ids=excluded.completed_lesson_mongo_ids,
        quiz_attempts=excluded.quiz_attempts,quiz_results=excluded.quiz_results,
        certificate_id=excluded.certificate_id,certificate_issued_at=excluded.certificate_issued_at,
        created_at=excluded.created_at,updated_at=excluded.updated_at`,
      [
        oid(enrollment._id), oid(enrollment.user), oid(enrollment.course),
        enrollment.status || "pending", enrollment.paymentProvider || "manual",
        enrollment.paymentReference || "", enrollment.paymentNote || "",
        enrollment.stripeCheckoutSessionId || "", enrollment.stripePaymentIntentId || "",
        enrollment.amountPaidUsd ?? null, enrollment.currency || "USD",
        JSON.stringify((enrollment.completedLessons || []).map(oid)),
        JSON.stringify(enrollment.quizAttempts || []),
        JSON.stringify(enrollment.quizResults || []),
        enrollment.certificateId || null, date(enrollment.certificateIssuedAt),
        date(enrollment.createdAt), date(enrollment.updatedAt),
      ],
    )
  }
  stats.enrollments = enrollments.length

  const services = await mongo.db.collection("services").find({}).toArray()
  for (const service of services) {
    await pgClient.query(
      `insert into services(
        mongo_id,title,slug,category,description,introduction,deliverables,outcome,image,image_alt,
        image_fit,sort_order,is_published,created_at,updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      on conflict (mongo_id) do update set
        title=excluded.title,slug=excluded.slug,category=excluded.category,
        description=excluded.description,introduction=excluded.introduction,
        deliverables=excluded.deliverables,outcome=excluded.outcome,image=excluded.image,
        image_alt=excluded.image_alt,image_fit=excluded.image_fit,sort_order=excluded.sort_order,
        is_published=excluded.is_published,created_at=excluded.created_at,updated_at=excluded.updated_at`,
      [
        oid(service._id), service.title, service.slug, service.category,
        service.description, service.introduction, JSON.stringify(service.deliverables || []),
        service.outcome, service.image || "", service.imageAlt || "",
        service.imageFit || "cover", Number(service.order || 0),
        service.isPublished === true, date(service.createdAt), date(service.updatedAt),
      ],
    )
  }
  stats.services = services.length

  const settings = await mongo.db.collection("servicecatalogsettings").find({}).toArray()
  for (const setting of settings) {
    await pgClient.query(
      `insert into service_catalog_settings(mongo_id,is_managed)
       values ($1,$2)
       on conflict (mongo_id) do update set is_managed=excluded.is_managed`,
      [String(setting._id), setting.isManaged === true],
    )
  }
  stats.servicecatalogsettings = settings.length

  await pgClient.query("commit")
  console.log(JSON.stringify({ ok: true, migrated: stats, errors: errors.length }))
} catch (error) {
  await pgClient.query("rollback").catch(() => {})
  console.error(JSON.stringify({ ok: false, errorType: error.name || "MigrationError", errorCode: error.code || null }))
  process.exitCode = 1
} finally {
  await pgClient.end().catch(() => {})
  await mongo.close()
}
