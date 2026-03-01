const mongoose = require("mongoose");

const collegeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["Govt", "Govt-Aided", "Private"],
    },
    logoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    logoPath: {
      type: String,
      trim: true,
      default: "",
    },
    placementRating: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    naacGrade: {
      type: String,
      required: true,
      enum: ["A++", "A+", "A", "B++", "B+"],
    },
  },
  {
    timestamps: true,
  }
);

collegeSchema.index({ name: 1, district: 1 }, { unique: true });

module.exports = mongoose.model("College", collegeSchema);
