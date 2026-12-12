import mongoose from "mongoose"

const quizAttemptSchema = new mongoose.Schema({
  quizId: { type: mongoose.Schema.Types.ObjectId, required: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  passed: { type: Boolean, required: true },
  submittedAt: { type: Date, required: true, default: Date.now },
}, { _id: false })

const quizResultSchema = new mongoose.Schema({
  quizId: { type: mongoose.Schema.Types.ObjectId, required: true },
  bestScore: { type: Number, required: true, min: 0, max: 100 },
  bestPassed: { type: Boolean, required: true },
  latestScore: { type: Number, required: true, min: 0, max: 100 },
  latestPassed: { type: Boolean, required: true },
  latestSubmittedAt: { type: Date, required: true },
}, { _id: false })

const enrollmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], required: true, default: "pending" },
  paymentProvider: { type: String, enum: ["free", "manual", "stripe"], default: "manual" },
  paymentReference: { type: String, default: "", trim: true, maxlength: 300 },
  paymentNote: { type: String, default: "", trim: true, maxlength: 2000 },
  stripeCheckoutSessionId: { type: String, default: "", trim: true, maxlength: 255 },
  stripePaymentIntentId: { type: String, default: "", trim: true, maxlength: 255 },
  amountPaidUsd: { type: Number, min: 0 },
  currency: { type: String, default: "USD", trim: true, uppercase: true, maxlength: 3 },
  completedLessons: { type: [{ type: mongoose.Schema.Types.ObjectId }], default: [] },
  quizAttempts: { type: [quizAttemptSchema], default: [] },
  quizResults: { type: [quizResultSchema], default: [] },
  certificateId: { type: String, default: undefined, unique: true, sparse: true },
  certificateIssuedAt: { type: Date, default: null },
}, { timestamps: true })

enrollmentSchema.index({ user: 1, course: 1 }, { unique: true })
enrollmentSchema.index({ status: 1, createdAt: -1 })

const Enrollment = mongoose.model("Enrollment", enrollmentSchema)
export default Enrollment
