import mongoose from "mongoose"
import { ROLES } from "../utils/permissions.js"

const permissionOverrideSchema = new mongoose.Schema({
  resource: { type: String, required: true, trim: true },
  action: { type: String, required: true, trim: true },
  allowed: { type: Boolean, required: true },
}, { _id: false })

const teamInvitationSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  role: { type: String, enum: ROLES, required: true },
  permissionOverrides: { type: [permissionOverrideSchema], default: [] },
  status: { type: String, enum: ["pending", "accepted", "revoked", "expired"], default: "pending" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true },
  acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  acceptedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null },
}, { timestamps: true })

teamInvitationSchema.index(
  { email: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
)
teamInvitationSchema.index({ status: 1, expiresAt: 1 })

const TeamInvitation = mongoose.model("TeamInvitation", teamInvitationSchema)
export default TeamInvitation
