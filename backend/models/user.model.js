import mongoose from "mongoose";

const permissionOverrideSchema = new mongoose.Schema({
  resource: { type: String, required: true, trim: true },
  action: { type: String, required: true, trim: true },
  allowed: { type: Boolean, required: true },
}, { _id: false })

const userSchema = mongoose.Schema({
    username: {
      type: String,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    profileImage: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["owner", "editor", "viewer", "user", "admin"],
      default: "viewer",
    },
    permissionOverrides: {
      type: [permissionOverrideSchema],
      default: [],
    },
    firebaseCustomClaims: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastActiveAt: {
      type: Date,
      default: null,
    },
    password: {
      type: String,
      default: "",
    },
  }, {
    timestamps: true,
  } //CreatedAt , UpdatedAt
)


const User = mongoose.model("User", userSchema)
export default User;