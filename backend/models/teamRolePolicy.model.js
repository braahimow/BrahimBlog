import mongoose from "mongoose"
import { ROLES } from "../utils/permissions.js"

const permissionSchema = new mongoose.Schema({
  resource: { type: String, required: true, trim: true },
  action: { type: String, required: true, trim: true },
  allowed: { type: Boolean, required: true },
}, { _id: false })

const teamRolePolicySchema = new mongoose.Schema({
  role: { type: String, enum: ROLES.filter((role) => role !== "owner"), required: true, unique: true },
  permissions: { type: [permissionSchema], default: [] },
}, { timestamps: true })

const TeamRolePolicy = mongoose.model("TeamRolePolicy", teamRolePolicySchema)
export default TeamRolePolicy
