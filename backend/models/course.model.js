import mongoose from "mongoose"

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  content: { type: String, required: true, maxlength: 100000 },
  videoUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  order: { type: Number, required: true, min: 0 },
}, { timestamps: false })

const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true, maxlength: 2000 },
  options: {
    type: [{ type: String, required: true, trim: true, maxlength: 500 }],
    validate: {
      validator: (options) => options.length >= 2,
      message: "Every quiz question must have at least two options",
    },
  },
  correctOptionIndex: { type: Number, required: true, min: 0 },
}, { timestamps: false })

questionSchema.pre("validate", function validateCorrectOption() {
  if (Number.isInteger(this.correctOptionIndex) && this.correctOptionIndex >= this.options.length) {
    this.invalidate("correctOptionIndex", "Correct option index must match an available option")
  }
})

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  questions: {
    type: [questionSchema],
    validate: {
      validator: (questions) => questions.length > 0,
      message: "Every quiz must have at least one question",
    },
  },
}, { timestamps: false })

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  },
  description: { type: String, required: true, trim: true, maxlength: 10000 },
  category: { type: String, required: true, trim: true, maxlength: 120 },
  categorySlug: { type: String, default: "", trim: true, lowercase: true, maxlength: 120 },
  level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
  duration: { type: String, required: true, trim: true, maxlength: 120 },
  priceUsd: { type: Number, required: true, min: 0 },
  thumbnailUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  paymentInstructions: { type: String, default: "", trim: true, maxlength: 5000 },
  pricingConfirmed: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: false },
  enrollmentCount: { type: Number, default: 0, min: 0, select: false },
  lessons: { type: [lessonSchema], default: [] },
  quizzes: { type: [quizSchema], default: [] },
}, { timestamps: true })

courseSchema.index({ isPublished: 1, createdAt: -1 })

courseSchema.pre("validate", function validatePublishingRequirements() {
  if (!this.isPublished) return
  if (!this.lessons.length) {
    this.invalidate("isPublished", "A course must have at least one valid lesson before it can be published")
  }
  if (this.priceUsd > 0 && !this.pricingConfirmed) {
    this.invalidate("pricingConfirmed", "Confirm the course price and duration before publishing a paid course")
  }
  if (this.priceUsd > 0 && !this.paymentInstructions?.trim()) {
    this.invalidate("paymentInstructions", "Payment instructions are required before publishing a paid course")
  }
})

const Course = mongoose.model("Course", courseSchema)
export default Course
