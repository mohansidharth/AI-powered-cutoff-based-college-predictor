const Cutoff = require("../models/Cutoff");
require("../models/College");

const chanceRank = {
  High: 1,
  Medium: 2,
  Low: 3,
};

const naacScoreMap = {
  "A++": 100,
  "A+": 92,
  A: 85,
  "B++": 75,
  "B+": 68,
};

const typeWeightMap = {
  Govt: 95,
  "Govt-Aided": 88,
  Private: 82,
};

const fiveYearWeights = {
  0: 0.4,
  1: 0.25,
  2: 0.18,
  3: 0.1,
  4: 0.07,
};

const categoryCompetitionAdjustmentMap = {
  OC: 0.7,
  BC: 0.45,
  MBC: 0.35,
  SC: 0.1,
  ST: -0.05,
};

const tierOneColleges = new Set([
  "College of Engineering, Guindy",
  "PSG College of Technology",
  "MIT Campus, Anna University",
  "Thiagarajar College of Engineering",
  "Government College of Technology",
  "Coimbatore Institute of Technology",
]);

const getChanceLevel = (inputCutoff, collegeCutoff) => {
  const gap = Number((inputCutoff - collegeCutoff).toFixed(1));

  if (gap >= 1) return "High";
  if (gap >= -1) return "Medium";
  return "Low";
};

const getTrend = (latestCutoff, previousCutoff) => {
  if (previousCutoff === null || previousCutoff === undefined) {
    return "N/A";
  }

  if (latestCutoff > previousCutoff) return "Up";
  if (latestCutoff < previousCutoff) return "Down";
  return "Stable";
};

const getAdmissionProbability = (cutoffDifference) => {
  const rawScore = 50 + cutoffDifference * 12;
  const boundedScore = Math.max(5, Math.min(95, rawScore));
  return Math.round(boundedScore);
};

const getWeightedFiveYearAverage = (trendData, latestYear, fallbackCutoff) => {
  const marksByYear = new Map(trendData.map((point) => [point.year, point.cutoffMark]));

  let weightedSum = 0;
  let totalWeight = 0;

  [0, 1, 2, 3, 4].forEach((offset) => {
    const year = latestYear - offset;
    const mark = marksByYear.get(year);
    const weight = fiveYearWeights[offset];

    if (mark !== undefined) {
      weightedSum += mark * weight;
      totalWeight += weight;
    }
  });

  if (!totalWeight) {
    return fallbackCutoff;
  }

  return Number((weightedSum / totalWeight).toFixed(2));
};

const getLinearRegressionProjection = (trendData, latestYear, fallbackCutoff) => {
  if (!trendData || trendData.length < 2) {
    return fallbackCutoff;
  }

  const sorted = [...trendData].sort((a, b) => a.year - b.year);
  const xs = sorted.map((point) => point.year - sorted[0].year);
  const ys = sorted.map((point) => point.cutoffMark);
  const n = xs.length;

  const sumX = xs.reduce((sum, value) => sum + value, 0);
  const sumY = ys.reduce((sum, value) => sum + value, 0);
  const sumXY = xs.reduce((sum, value, index) => sum + value * ys[index], 0);
  const sumX2 = xs.reduce((sum, value) => sum + value * value, 0);

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) {
    return fallbackCutoff;
  }

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  const nextX = latestYear + 1 - sorted[0].year;

  return Number((intercept + slope * nextX).toFixed(2));
};

const getTrendGrowthRate = (trendData) => {
  if (!trendData || trendData.length < 2) {
    return 0;
  }

  const sorted = [...trendData].sort((a, b) => a.year - b.year);
  const deltas = [];

  for (let index = 1; index < sorted.length; index += 1) {
    deltas.push(sorted[index].cutoffMark - sorted[index - 1].cutoffMark);
  }

  const avgDelta = deltas.reduce((sum, value) => sum + value, 0) / deltas.length;

  if (avgDelta >= 1.2) return 1;
  if (avgDelta >= 0.5) return 0.6;
  if (avgDelta >= 0.2) return 0.35;
  if (avgDelta <= -1) return -0.8;
  if (avgDelta <= -0.4) return -0.45;

  return 0;
};

const getProjectedRequiredCutoff = ({
  trendData,
  latestYear,
  latestCutoff,
  category,
  collegeName,
}) => {
  const weightedAverage = getWeightedFiveYearAverage(
    trendData,
    latestYear,
    latestCutoff
  );
  const regressionProjection = getLinearRegressionProjection(
    trendData,
    latestYear,
    latestCutoff
  );
  const trendGrowthRate = getTrendGrowthRate(trendData);
  const categoryAdjustment = categoryCompetitionAdjustmentMap[category] ?? 0;

  let projected =
    weightedAverage * 0.6 + regressionProjection * 0.4 + trendGrowthRate + categoryAdjustment;

  if (tierOneColleges.has(collegeName)) {
    projected = Math.max(projected, latestCutoff + 0.6);
  }

  const requiredCutoff = Number(Math.max(0, Math.min(200, projected)).toFixed(1));

  return {
    requiredCutoff,
    weightedAverage: Number(weightedAverage.toFixed(1)),
    regressionProjection: Number(regressionProjection.toFixed(1)),
    trendGrowthRate,
    categoryAdjustment,
  };
};

const getCollegeScore = ({ admissionProbability, placementRating, naacGrade, collegeType }) => {
  const placementScore = Number(placementRating || 0) * 10;
  const naacScore = naacScoreMap[naacGrade] ?? 70;
  const typeScore = typeWeightMap[collegeType] ?? 80;

  const qualityScore = placementScore * 0.5 + naacScore * 0.3 + typeScore * 0.2;
  const overallScore = admissionProbability * 0.55 + qualityScore * 0.45;

  return {
    qualityScore: Math.round(qualityScore),
    collegeScore: Math.round(overallScore),
  };
};

const predictColleges = async (req, res) => {
  try {
    const { cutoff, category, department, district } = req.body;

    if (cutoff === undefined || !category || !department) {
      return res.status(400).json({
        success: false,
        message: "cutoff, category, and department are required",
      });
    }

    const normalizedDepartment = String(department).trim().toUpperCase();
    const normalizedCategory = String(category).trim().toUpperCase();
    const normalizedDistrict = district ? String(district).trim() : null;
    const numericCutoff = Number(cutoff);

    if (Number.isNaN(numericCutoff) || numericCutoff < 0 || numericCutoff > 200) {
      return res.status(400).json({
        success: false,
        message: "cutoff must be a number between 0 and 200",
      });
    }

    const latestRecord = await Cutoff.findOne({
      department: normalizedDepartment,
      category: normalizedCategory,
    })
      .sort({ year: -1 })
      .select("year");

    if (!latestRecord) {
      return res.status(200).json({
        success: true,
        input: {
          cutoff: numericCutoff,
          category: normalizedCategory,
          department: normalizedDepartment,
          district: normalizedDistrict,
        },
        latestYear: null,
        totalMatches: 0,
        results: [],
      });
    }

    const latestYear = latestRecord.year;
    const previousYear = latestYear - 1;
    const trendStartYear = latestYear - 4;

    const latestCutoffs = await Cutoff.find({
      department: normalizedDepartment,
      category: normalizedCategory,
      year: latestYear,
    }).populate(
      "collegeId",
      "name district type logoUrl logoPath placementRating naacGrade"
    );

    const trendCutoffs = await Cutoff.find({
      department: normalizedDepartment,
      category: normalizedCategory,
      year: { $gte: trendStartYear, $lte: latestYear },
    }).select("collegeId year cutoffMark");

    const trendMap = new Map();

    trendCutoffs.forEach((item) => {
      const key = String(item.collegeId);
      if (!trendMap.has(key)) {
        trendMap.set(key, []);
      }

      trendMap.get(key).push({
        year: item.year,
        cutoffMark: item.cutoffMark,
      });
    });

    const filtered = latestCutoffs.filter((item) => {
      if (!item.collegeId) return false;

      if (!normalizedDistrict) return true;

      return (
        item.collegeId.district.toLowerCase() === normalizedDistrict.toLowerCase()
      );
    });

    const results = filtered
      .map((item) => {
        const trendData = (trendMap.get(String(item.collegeId._id)) || []).sort(
          (a, b) => a.year - b.year
        );

        const previousYearCutoff =
          trendData.find((point) => point.year === previousYear)?.cutoffMark ?? null;

        const {
          requiredCutoff,
          weightedAverage,
          regressionProjection,
          trendGrowthRate,
          categoryAdjustment,
        } = getProjectedRequiredCutoff({
          trendData,
          latestYear,
          latestCutoff: item.cutoffMark,
          category: normalizedCategory,
          collegeName: item.collegeId.name,
        });

        const cutoffDifference = Number((numericCutoff - requiredCutoff).toFixed(1));
        const chance = getChanceLevel(numericCutoff, requiredCutoff);
        const admissionProbability = getAdmissionProbability(cutoffDifference);
        const placementRating = item.collegeId.placementRating;
        const naacGrade = item.collegeId.naacGrade;
        const collegeType = item.collegeId.type;
        const { qualityScore, collegeScore } = getCollegeScore({
          admissionProbability,
          placementRating,
          naacGrade,
          collegeType,
        });

        return {
          college: item.collegeId.name,
          collegeLogo: item.collegeId.logoPath || item.collegeId.logoUrl || "",
          district: item.collegeId.district,
          collegeType,
          placementRating,
          naacGrade,
          qualityScore,
          collegeScore,
          department: item.department,
          category: item.category,
          latestYear,
          lastYearCutoff: item.cutoffMark,
          requiredCutoff,
          weightedAverage,
          regressionProjection,
          trendGrowthRate,
          categoryAdjustment,
          previousYearCutoff: previousYearCutoff ?? null,
          cutoffDifference,
          admissionProbability,
          cutoffTrend: trendData,
          trend: getTrend(item.cutoffMark, previousYearCutoff),
          chance,
        };
      })
      .sort((a, b) => {
        if (b.collegeScore !== a.collegeScore) {
          return b.collegeScore - a.collegeScore;
        }

        if (chanceRank[a.chance] !== chanceRank[b.chance]) {
          return chanceRank[a.chance] - chanceRank[b.chance];
        }

        if (b.cutoffDifference !== a.cutoffDifference) {
          return b.cutoffDifference - a.cutoffDifference;
        }

        return a.college.localeCompare(b.college);
      });

    return res.status(200).json({
      success: true,
      input: {
        cutoff: numericCutoff,
        category: normalizedCategory,
        department: normalizedDepartment,
        district: normalizedDistrict,
      },
      latestYear,
      totalMatches: results.length,
      results,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = { predictColleges };
