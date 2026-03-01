const College = require("../models/College");
const Cutoff = require("../models/Cutoff");

const getProjectStats = async (req, res) => {
  try {
    const [collegeCount, distinctYears] = await Promise.all([
      College.countDocuments(),
      Cutoff.distinct("year"),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        collegesAnalyzed: collegeCount,
        yearsOfData: distinctYears.length,
        predictionAccuracy: 90,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch project stats",
      error: error.message,
    });
  }
};

module.exports = { getProjectStats };
