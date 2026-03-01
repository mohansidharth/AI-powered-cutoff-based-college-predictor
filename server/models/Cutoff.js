const mongoose = require("mongoose");

const cutoffSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      required: true,
      enum: ["OC", "BC", "MBC", "SC", "ST"],
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
    },
    cutoffMark: {
      type: Number,
      required: true,
      min: 0,
      max: 200,
    },
  },
  {
    timestamps: true,
  }
);

cutoffSchema.index(
  { collegeId: 1, department: 1, category: 1, year: 1 },
  { unique: true }
);

module.exports = mongoose.model("Cutoff", cutoffSchema);
