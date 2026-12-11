import dotenv from "dotenv"
import mongoose from "mongoose"
import connectMongoDB from "../db/connectDB.js"
import PermissionAudit from "../models/permissionAudit.model.js"
import User from "../models/user.model.js"

dotenv.config()

const accountIdentifier = process.argv[2]?.trim()

if (!accountIdentifier) {
  console.error("Usage: npm run make-owner -- <account-email-or-username>")
  process.exitCode = 1
} else {
  try {
    await connectMongoDB()
    const accountQuery = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountIdentifier)
      ? { email: accountIdentifier.toLowerCase() }
      : { username: accountIdentifier }
    const session = await mongoose.startSession()
    try {
      const bootstrapOwner = async (activeSession) => {
        const ownerQuery = User.findOne(accountQuery)
        if (activeSession) ownerQuery.session(activeSession)
        const owner = await ownerQuery
        if (!owner) throw new Error(`Account not found for ${accountIdentifier}`)
        if (owner.isActive === false) throw new Error("The initial Owner account must be active")

        const otherOwnerQuery = User.findOne({
          role: "owner",
          _id: { $ne: owner._id },
        })
        if (activeSession) otherOwnerQuery.session(activeSession)
        const otherOwner = await otherOwnerQuery
        if (otherOwner) {
          throw new Error("An Owner already exists; use Team & Permissions to manage ownership")
        }

        const updateOptions = activeSession
          ? { session: activeSession, runValidators: true }
          : { runValidators: true }
        const legacyAdmins = await User.updateMany(
          { role: "admin", _id: { $ne: owner._id } },
          { $set: { role: "editor", permissionOverrides: [] } },
          updateOptions,
        )
        await User.updateMany(
          { role: "user" },
          { $set: { role: "viewer" } },
          updateOptions,
        )

        const previousRole = owner.role
        owner.role = "owner"
        owner.permissionOverrides = []
        await owner.save(activeSession ? { session: activeSession } : {})
        await PermissionAudit.create([{
          actor: owner._id,
          targetUser: owner._id,
          action: "system.owner_bootstrapped",
          details: {
            email: owner.email,
            previousRole,
            legacyAdminsConverted: legacyAdmins.modifiedCount,
          },
        }], activeSession ? { session: activeSession } : {})
      }

      try {
        await session.withTransaction(() => bootstrapOwner(session))
      } catch (error) {
        if (error.code !== 20
          && !error.message.includes("Transaction numbers are only allowed on a replica set member or mongos")) {
          throw error
        }

        console.warn("MongoDB is standalone; bootstrapping the Owner without a transaction.")
        await bootstrapOwner()
      }
    } finally {
      await session.endSession()
    }

    console.log(`Owner role bootstrapped for ${accountIdentifier}. Other legacy admins were converted to Editors.`)
  } catch (error) {
    console.error(`Unable to bootstrap Owner role: ${error.message}`)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
