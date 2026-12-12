import { createHash, randomBytes } from "node:crypto"
import mongoose from "mongoose"
import Post from "../models/post.model.js"
import User from "../models/user.model.js"
import TeamInvitation from "../models/teamInvitation.model.js"
import TeamRolePolicy from "../models/teamRolePolicy.model.js"
import PermissionAudit from "../models/permissionAudit.model.js"
import { deleteCloudinaryImage } from "../utils/cloudinaryImage.js"
import {
  getEffectivePermissions,
  normalizeRole,
  PERMISSION_CATALOG,
  ROLES,
  validatePermissionOverrides,
} from "../utils/permissions.js"
import {
  getFirebaseCustomClaimAllowlist,
  setManagedFirebaseClaims,
} from "../utils/firebaseAdmin.js"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const invitationLifetimeMs = 7 * 24 * 60 * 60 * 1000

const httpError = (status, message) => Object.assign(new Error(message), { status })
const messageFrom = (error) => error?.message || "Unexpected server error"

const respondToError = (res, error, fallback) => {
  if (error?.status) return res.status(error.status).json({ error: error.message })
  if (error?.code === 11000) return res.status(409).json({ error: "A pending invitation already exists for this email" })
  if (error?.name === "ValidationError") return res.status(400).json({ error: error.message })
  console.error(`${fallback}: ${messageFrom(error)}`)
  return res.status(500).json({ error: fallback })
}

const withTransaction = async (operation) => {
  const session = await mongoose.startSession()
  try {
    try {
      let result
      await session.withTransaction(async () => {
        result = await operation(session)
      })
      return result
    } catch (error) {
      const message = error?.message || ""
      const transactionUnavailable = error?.code === 20
        || message.includes("Transaction numbers are only allowed on a replica set member or mongos")
        || message.includes("This MongoDB deployment does not support retryable writes")
      if (!transactionUnavailable) {
        throw error
      }

      console.warn("MongoDB is standalone; applying team changes without a transaction.")
      return await operation()
    }
  } finally {
    await session.endSession()
  }
}

const writeAudit = (session, { actor, targetUser = null, action, details = {} }) =>
  PermissionAudit.create(
    [{ actor, targetUser, action, details }],
    session ? { session } : {},
  )

const withSession = (query, session) => session ? query.session(session) : query
const sessionOptions = (session, options = {}) => session
  ? { ...options, session }
  : options

const accountCreatedAt = (user) =>
  user.createdAt || (user._id?.getTimestamp ? user._id.getTimestamp() : null)

const memberResponse = (user, { includePermissions = false, includeFirebase = false } = {}) => {
  const result = {
    _id: user._id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    profileImage: user.profileImage || "",
    role: normalizeRole(user.role),
    isActive: user.isActive !== false,
    dateAdded: accountCreatedAt(user),
    lastActiveAt: user.lastActiveAt || null,
    postCount: user.postCount || 0,
  }
  if (includePermissions) {
    result.permissionOverrides = user.permissionOverrides || []
    result.effectivePermissions = getEffectivePermissions(user)
  }
  if (includeFirebase) {
    result.firebaseLinked = Boolean(user.firebaseUid)
    result.firebaseCustomClaims = user.firebaseCustomClaims || []
  }
  return result
}

const withRolePolicy = async (user) => {
  const member = typeof user.toObject === "function" ? user.toObject() : user
  const role = normalizeRole(member.role)
  if (role === "owner") return { ...member, rolePermissionOverrides: [] }

  const policy = await TeamRolePolicy.findOne({ role }).select("permissions").lean()
  return { ...member, rolePermissionOverrides: policy?.permissions || [] }
}

const cleanPermissionOverrides = (permissions) =>
  permissions.map(({ resource, action, allowed }) => ({ resource, action, allowed }))

const ensureAnotherActiveOwner = async (session, targetUserId) => {
  const query = User.countDocuments({
    role: "owner",
    isActive: { $ne: false },
    _id: { $ne: targetUserId },
  })
  const count = await withSession(query, session)
  if (!count) throw httpError(409, "At least one active Owner must remain")
}

const findTeamMember = async (userId, session) => {
  if (!mongoose.isValidObjectId(userId)) throw httpError(400, "Invalid user ID")
  const query = User.findById(userId)
  if (session) query.session(session)
  const user = await query
  if (!user) throw httpError(404, "User not found")
  return user
}

const memberPermissionOptions = (user) => {
  const role = normalizeRole(user.role)
  return ROLES.includes(role) ? role : "viewer"
}

const editablePermissionsForRole = (role) =>
  Object.entries(PERMISSION_CATALOG).flatMap(([resource, actions]) =>
    actions
      .filter((action) => !validatePermissionOverrides(role, [
        { resource, action, allowed: true },
      ]).error)
      .map((action) => ({ resource, action })),
  )

export const getTeamConfig = async (_req, res) => {
  try {
    const savedPolicies = await TeamRolePolicy.find().lean()
    const policyByRole = new Map(savedPolicies.map((policy) => [policy.role, policy.permissions]))
    const rolePermissions = Object.fromEntries(ROLES.map((role) => [
      role,
      getEffectivePermissions({
        role,
        permissionOverrides: [],
        rolePermissionOverrides: policyByRole.get(role) || [],
      }),
    ]))

    return res.status(200).json({
      roles: [
        { id: "owner", label: "Owner", description: "Full access to all dashboard features and system configurations." },
        { id: "editor", label: "Editor", description: "Create, edit, and manage website content, blogs, courses, and media." },
        { id: "viewer", label: "Viewer", description: "View dashboard information, content, and authorized reports without modifying anything." },
      ],
      permissions: PERMISSION_CATALOG,
      editablePermissions: Object.fromEntries(
        ROLES
          .filter((role) => role !== "owner")
          .map((role) => [role, editablePermissionsForRole(role)]),
      ),
      rolePermissions,
      firebaseCustomClaimAllowlist: getFirebaseCustomClaimAllowlist(),
      firebaseClaimsAreAppAuthorization: false,
    })
  } catch (error) {
    return respondToError(res, error, "Unable to load team configuration")
  }
}

export const updateTeamRolePolicy = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can edit role permissions" })
  }

  const { role } = req.params
  if (!ROLES.includes(role) || role === "owner") {
    return res.status(400).json({ error: "Only Editor and Viewer role permissions can be changed" })
  }

  const validated = validatePermissionOverrides(role, req.body?.permissions)
  if (validated.error) return res.status(400).json({ error: validated.error })

  try {
    const policy = await withTransaction(async (session) => {
      const query = TeamRolePolicy.findOne({ role })
      const existing = await withSession(query, session)
      const previousPermissions = existing?.permissions || []
      const permissions = cleanPermissionOverrides(validated.value)

      const updated = existing || new TeamRolePolicy({ role })
      updated.permissions = permissions
      await updated.save(sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        action: "team.role_permissions_changed",
        details: { role, previousPermissions, permissions },
      })
      return updated
    })

    return res.status(200).json({
      role,
      permissions: policy.permissions,
      effectivePermissions: getEffectivePermissions({
        role,
        permissionOverrides: [],
        rolePermissionOverrides: policy.permissions,
      }),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to update role permissions")
  }
}

export const getTeamMembers = async (req, res) => {
  try {
    const [users, postCounts, rolePolicies] = await Promise.all([
      User.find().select("-password -firebaseUid").sort({ createdAt: -1, _id: -1 }).lean(),
      Post.aggregate([{ $group: { _id: "$author", count: { $sum: 1 } } }]),
      TeamRolePolicy.find().lean(),
    ])
    const countsByUserId = new Map(postCounts.map(({ _id, count }) => [String(_id), count]))
    const policyByRole = new Map(rolePolicies.map((policy) => [policy.role, policy.permissions]))
    const canManageRoles = normalizeRole(req.user.role) === "owner"
    const members = users.map((user) => {
      user.postCount = countsByUserId.get(String(user._id)) || 0
      user.rolePermissionOverrides = policyByRole.get(normalizeRole(user.role)) || []
      return memberResponse(user, { includePermissions: canManageRoles })
    })
    return res.status(200).json(members)
  } catch (error) {
    return respondToError(res, error, "Unable to load team members")
  }
}

export const getTeamMember = async (req, res) => {
  try {
    const user = await findTeamMember(req.params.userId)
    const canManageRoles = normalizeRole(req.user.role) === "owner"
    const safeUser = await withRolePolicy(user)
    safeUser.postCount = await Post.countDocuments({ author: user._id })
    return res.status(200).json(memberResponse(safeUser, {
      includePermissions: canManageRoles,
      includeFirebase: canManageRoles,
    }))
  } catch (error) {
    return respondToError(res, error, "Unable to load team member")
  }
}

export const updateTeamMemberProfile = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can edit team member details" })
  }

  const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : ""
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""
  if (!fullName || fullName.length > 120 || !emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a name and a valid email address" })
  }

  try {
    const updatedUser = await withTransaction(async (session) => {
      const user = await findTeamMember(req.params.userId, session)
      const emailQuery = User.findOne({
        email,
        _id: { $ne: user._id },
      })
      if (await withSession(emailQuery, session)) {
        throw httpError(409, "That email address is already in use")
      }

      const previousDetails = { fullName: user.fullName, email: user.email }
      user.fullName = fullName
      user.email = email
      await user.save(sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        targetUser: user._id,
        action: "team.member_details_changed",
        details: {
          previousDetails,
          fullName,
          email,
        },
      })
      return user
    })

    return res.status(200).json(memberResponse(await withRolePolicy(updatedUser), {
      includePermissions: true,
      includeFirebase: true,
    }))
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ error: "That email address is already in use" })
    }
    return respondToError(res, error, "Unable to update team member details")
  }
}

export const updateTeamMemberRole = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can change team roles" })
  }
  const { role } = req.body || {}
  if (!ROLES.includes(role)) return res.status(400).json({ error: "role must be owner, editor, or viewer" })

  try {
    const updatedUser = await withTransaction(async (session) => {
      const user = await findTeamMember(req.params.userId, session)
      const previousRole = normalizeRole(user.role)
      if (previousRole === "owner" && role !== "owner") {
        await ensureAnotherActiveOwner(session, user._id)
      }
      if (previousRole === role) return user

      user.role = role
      user.permissionOverrides = []
      await user.save(sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        targetUser: user._id,
        action: role === "owner" ? "team.owner_assigned" : "team.role_changed",
        details: { previousRole, role, permissionOverridesReset: true },
      })
      return user
    })
    return res.status(200).json(memberResponse(await withRolePolicy(updatedUser), {
      includePermissions: true,
      includeFirebase: true,
    }))
  } catch (error) {
    return respondToError(res, error, "Unable to update team role")
  }
}

export const updateTeamMemberPermissions = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can manage permissions" })
  }
  if (!Array.isArray(req.body?.permissions)) {
    return res.status(400).json({ error: "permissions must be an array" })
  }

  try {
    const result = await withTransaction(async (session) => {
      const user = await findTeamMember(req.params.userId, session)
      const role = memberPermissionOptions(user)
      if (role === "owner" && req.body.permissions.length) {
        throw httpError(400, "Owners have full access and do not use permission overrides")
      }
      const validated = validatePermissionOverrides(role, req.body.permissions)
      if (validated.error) throw httpError(400, validated.error)

      const previousPermissions = cleanPermissionOverrides(user.permissionOverrides || [])
      user.permissionOverrides = cleanPermissionOverrides(validated.value)
      await user.save(sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        targetUser: user._id,
        action: "team.permissions_changed",
        details: {
          role,
          previousPermissions,
          permissions: user.permissionOverrides,
        },
      })
      return user
    })
    return res.status(200).json(memberResponse(await withRolePolicy(result), {
      includePermissions: true,
      includeFirebase: true,
    }))
  } catch (error) {
    return respondToError(res, error, "Unable to update team permissions")
  }
}

export const updateTeamMemberStatus = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can suspend or restore team accounts" })
  }
  if (typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ error: "isActive must be true or false" })
  }
  if (String(req.user._id) === req.params.userId && !req.body.isActive) {
    return res.status(400).json({ error: "You cannot suspend your own account" })
  }

  try {
    const updatedUser = await withTransaction(async (session) => {
      const user = await findTeamMember(req.params.userId, session)
      if (!req.body.isActive && normalizeRole(user.role) === "owner" && user.isActive !== false) {
        await ensureAnotherActiveOwner(session, user._id)
      }
      const previousStatus = user.isActive !== false
      user.isActive = req.body.isActive
      await user.save(sessionOptions(session))
      if (previousStatus !== user.isActive) {
        await writeAudit(session, {
          actor: req.user._id,
          targetUser: user._id,
          action: user.isActive ? "team.account_restored" : "team.account_suspended",
          details: { previousStatus, isActive: user.isActive },
        })
      }
      return user
    })
    return res.status(200).json(memberResponse(await withRolePolicy(updatedUser), {
      includePermissions: true,
      includeFirebase: true,
    }))
  } catch (error) {
    return respondToError(res, error, "Unable to update team account status")
  }
}

export const removeTeamMember = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can remove team members" })
  }
  if (String(req.user._id) === req.params.userId) {
    return res.status(400).json({ error: "You cannot remove your own account" })
  }

  try {
    const deleted = await withTransaction(async (session) => {
      const user = await findTeamMember(req.params.userId, session)
      if (normalizeRole(user.role) === "owner") {
        await ensureAnotherActiveOwner(session, user._id)
      }
      const posts = await withSession(Post.find({ author: user._id }).select("image"), session)
      await Post.deleteMany({ author: user._id }, sessionOptions(session))
      await user.deleteOne(sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        targetUser: user._id,
        action: "team.member_removed",
        details: { role: normalizeRole(user.role), postsRemoved: posts.length },
      })
      return { posts, profileImage: user.profileImage }
    })

    try {
      await Promise.all([
        deleteCloudinaryImage(deleted.profileImage),
        ...deleted.posts.map((post) => deleteCloudinaryImage(post.image)),
      ])
    } catch (error) {
      console.error(`Team member was removed, but some media cleanup failed: ${messageFrom(error)}`)
      return res.status(200).json({
        message: "Team member removed. Some associated media could not be deleted and needs cleanup.",
        mediaCleanupFailed: true,
      })
    }

    return res.status(200).json({ message: "Team member removed" })
  } catch (error) {
    return respondToError(res, error, "Unable to remove team member")
  }
}

export const createTeamInvitation = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can invite team members" })
  }
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""
  const role = req.body?.role
  if (!emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address" })
  }
  if (!ROLES.includes(role)) return res.status(400).json({ error: "role must be owner, editor, or viewer" })
  const permissions = req.body?.permissions ?? []
  const validated = validatePermissionOverrides(role, permissions)
  if (validated.error) return res.status(400).json({ error: validated.error })
  if (role === "owner" && permissions.length) {
    return res.status(400).json({ error: "Owners have full access and do not use permission overrides" })
  }

  const rawToken = randomBytes(32).toString("base64url")
  const tokenHash = createHash("sha256").update(rawToken).digest("hex")
  const expiresAt = new Date(Date.now() + invitationLifetimeMs)

  try {
    const invitation = await withTransaction(async (session) => {
      await TeamInvitation.updateMany(
        { email, status: "pending", expiresAt: { $lte: new Date() } },
        { $set: { status: "expired" } },
        sessionOptions(session),
      )
      const existing = await withSession(TeamInvitation.findOne({ email, status: "pending" }), session)
      if (existing) throw httpError(409, "A pending invitation already exists for this email")

      const [created] = await TeamInvitation.create([{
        email,
        tokenHash,
        role,
        permissionOverrides: cleanPermissionOverrides(permissions),
        createdBy: req.user._id,
        expiresAt,
      }], sessionOptions(session))
      await writeAudit(session, {
        actor: req.user._id,
        action: "team.invitation_created",
        details: { email, role, expiresAt },
      })
      return created
    })

    return res.status(201).json({
      invitation: {
        _id: invitation._id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
      },
      token: rawToken,
      message: "Invitation created. Copy and share the one-time link; it will not be shown again.",
    })
  } catch (error) {
    return respondToError(res, error, "Unable to create team invitation")
  }
}

export const getTeamInvitations = async (_req, res) => {
  try {
    const now = new Date()
    const invitations = await TeamInvitation.find()
      .select("-tokenHash")
      .populate("createdBy", "fullName username")
      .populate("acceptedBy", "fullName username")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()
    return res.status(200).json(invitations.map((invitation) => ({
      ...invitation,
      status: invitation.status === "pending" && invitation.expiresAt <= now
        ? "expired"
        : invitation.status,
    })))
  } catch (error) {
    return respondToError(res, error, "Unable to load team invitations")
  }
}

export const revokeTeamInvitation = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can revoke invitations" })
  }
  if (!mongoose.isValidObjectId(req.params.invitationId)) {
    return res.status(400).json({ error: "Invalid invitation ID" })
  }

  try {
    const invitation = await withTransaction(async (session) => {
      const updated = await TeamInvitation.findOneAndUpdate(
        { _id: req.params.invitationId, status: "pending" },
        { $set: { status: "revoked", revokedAt: new Date() } },
        sessionOptions(session, { new: true }),
      )
      if (!updated) throw httpError(404, "Pending invitation not found")
      await writeAudit(session, {
        actor: req.user._id,
        action: "team.invitation_revoked",
        details: { email: updated.email, role: updated.role },
      })
      return updated
    })
    return res.status(200).json({ invitation })
  } catch (error) {
    return respondToError(res, error, "Unable to revoke invitation")
  }
}

export const acceptTeamInvitation = async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : ""
  if (token.length < 32 || token.length > 256) {
    return res.status(400).json({ error: "A valid invitation token is required" })
  }

  const tokenHash = createHash("sha256").update(token).digest("hex")
  try {
    const acceptedUser = await withTransaction(async (session) => {
      const invitationQuery = TeamInvitation.findOne({
        tokenHash,
        status: "pending",
        expiresAt: { $gt: new Date() },
      })
      const invitation = await withSession(invitationQuery, session)
      if (!invitation) throw httpError(410, "This invitation is invalid, expired, or already used")

      const user = await findTeamMember(req.user._id, session)
      if (user.email.trim().toLowerCase() !== invitation.email) {
        throw httpError(403, "Sign in with the email address this invitation was sent to")
      }
      if (user.isActive === false) throw httpError(403, "This account is disabled")

      const previousRole = normalizeRole(user.role)
      user.role = invitation.role
      user.permissionOverrides = cleanPermissionOverrides(invitation.permissionOverrides || [])
      await user.save(sessionOptions(session))

      invitation.status = "accepted"
      invitation.acceptedBy = user._id
      invitation.acceptedAt = new Date()
      await invitation.save(sessionOptions(session))
      await writeAudit(session, {
        actor: user._id,
        targetUser: user._id,
        action: "team.invitation_accepted",
        details: { email: invitation.email, previousRole, role: invitation.role },
      })
      return user
    })

    return res.status(200).json({
      message: "Invitation accepted",
      user: memberResponse(await withRolePolicy(acceptedUser), { includePermissions: true }),
    })
  } catch (error) {
    if (error.status === 410) {
      await TeamInvitation.updateOne(
        { tokenHash, status: "pending", expiresAt: { $lte: new Date() } },
        { $set: { status: "expired" } },
      ).catch((updateError) => console.error(`Unable to expire invitation: ${messageFrom(updateError)}`))
    }
    return respondToError(res, error, "Unable to accept invitation")
  }
}

export const getPermissionAuditLog = async (_req, res) => {
  try {
    const events = await PermissionAudit.find()
      .populate("actor", "fullName username email")
      .populate("targetUser", "fullName username email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()
    return res.status(200).json(events)
  } catch (error) {
    return respondToError(res, error, "Unable to load permission audit log")
  }
}

export const updateFirebaseCustomClaims = async (req, res) => {
  if (normalizeRole(req.user?.role) !== "owner") {
    return res.status(403).json({ error: "Only an Owner can assign Firebase custom claims" })
  }
  const claims = req.body?.claims
  if (!Array.isArray(claims) || claims.some((claim) => typeof claim !== "string")
    || new Set(claims).size !== claims.length) {
    return res.status(400).json({ error: "claims must be a list of unique claim names" })
  }

  const allowed = new Set(getFirebaseCustomClaimAllowlist())
  if (claims.some((claim) => !allowed.has(claim))) {
    return res.status(400).json({ error: "One or more Firebase claims are not allowlisted by the server" })
  }

  let user
  try {
    user = await findTeamMember(req.params.userId)
    if (!user.firebaseUid) {
      return res.status(409).json({ error: "This account has not linked a Firebase sign-in" })
    }
    const previousClaims = user.firebaseCustomClaims || []
    await setManagedFirebaseClaims(user.firebaseUid, claims, previousClaims)

    try {
      const updatedUser = await withTransaction(async (session) => {
        const freshUser = await findTeamMember(user._id, session)
        const before = freshUser.firebaseCustomClaims || []
        freshUser.firebaseCustomClaims = claims
        await freshUser.save(sessionOptions(session))
        await writeAudit(session, {
          actor: req.user._id,
          targetUser: freshUser._id,
          action: "team.firebase_claims_changed",
          details: { previousClaims: before, claims },
        })
        return freshUser
      })
      return res.status(200).json(memberResponse(await withRolePolicy(updatedUser), {
        includePermissions: true,
        includeFirebase: true,
      }))
    } catch (error) {
      try {
        await setManagedFirebaseClaims(user.firebaseUid, previousClaims, claims)
      } catch (rollbackError) {
        console.error(`Firebase claim rollback failed for ${user._id}: ${messageFrom(rollbackError)}`)
      }
      throw error
    }
  } catch (error) {
    if (error?.code?.startsWith?.("auth/") || error?.code === "firebase-admin/invalid-credentials") {
      console.error(`Firebase custom claims update failed: ${messageFrom(error)}`)
      return res.status(502).json({ error: "Firebase custom claims could not be updated; no application role was changed" })
    }
    return respondToError(res, error, "Unable to update Firebase custom claims")
  }
}
