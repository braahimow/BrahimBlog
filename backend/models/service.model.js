import mongoose from "mongoose"

const serviceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  },
  category: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  introduction: { type: String, required: true, trim: true, maxlength: 5000 },
  deliverables: {
    type: [{ type: String, required: true, trim: true, maxlength: 500 }],
    validate: {
      validator: (items) => items.length > 0,
      message: "Add at least one service deliverable",
    },
  },
  outcome: { type: String, required: true, trim: true, maxlength: 3000 },
  image: { type: String, default: "", trim: true, maxlength: 2048 },
  imageAlt: { type: String, default: "", trim: true, maxlength: 300 },
  imageFit: { type: String, enum: ["cover", "contain"], default: "cover" },
  order: { type: Number, default: 0, min: 0, max: 999 },
  isPublished: { type: Boolean, default: false },
}, { timestamps: true })

serviceSchema.index({ isPublished: 1, order: 1, createdAt: 1 })

const Service = mongoose.model("Service", serviceSchema)
export default Service
