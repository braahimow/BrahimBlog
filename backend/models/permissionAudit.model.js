import mongoose from "mongoose"

const permissionAuditSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  action: { type: String, required: true, trim: true, maxlength: 120 },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: { createdAt: true, updatedAt: false } })

permissionAuditSchema.index({ createdAt: -1 })
permissionAuditSchema.index({ targetUser: 1, createdAt: -1 })

const PermissionAudit = mongoose.model("PermissionAudit", permissionAuditSchema)
export default PermissionAudit
