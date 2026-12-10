import dotenv from "dotenv"
import mongoose from "mongoose"
import connectMongoDB from "../db/connectDB.js"
import PermissionAudit from "../models/permissionAudit.model.js"
import User from "../models/user.model.js"

dotenv.config()

const email = process.argv[2]?.trim().toLowerCase()

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run make-owner -- <account-email>")
  process.exitCode = 1
} else {
  try {
    await connectMongoDB()
    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        const owner = await User.findOne({ email }).session(session)
        if (!owner) throw new Error(`Account not found for ${email}`)
        if (owner.isActive === false) throw new Error("The initial Owner account must be active")

        const otherOwner = await User.findOne({
          role: "owner",
          _id: { $ne: owner._id },
        }).session(session)
        if (otherOwner) {
          throw new Error("An Owner already exists; use Team & Permissions to manage ownership")
        }

        const legacyAdmins = await User.updateMany(
          { role: "admin", _id: { $ne: owner._id } },
          { $set: { role: "editor", permissionOverrides: [] } },
          { session, runValidators: true },
        )
        await User.updateMany(
          { role: "user" },
          { $set: { role: "viewer" } },
          { session, runValidators: true },
        )

        const previousRole = owner.role
        owner.role = "owner"
        owner.permissionOverrides = []
        await owner.save({ session })
        await PermissionAudit.create([{
          actor: owner._id,
          targetUser: owner._id,
          action: "system.owner_bootstrapped",
          details: {
            email,
            previousRole,
            legacyAdminsConverted: legacyAdmins.modifiedCount,
          },
        }], { session })
      })
    } finally {
      await session.endSession()
    }

    console.log(`Owner role bootstrapped for ${email}. Other legacy admins were converted to Editors.`)
  } catch (error) {
    console.error(`Unable to bootstrap Owner role: ${error.message}`)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
