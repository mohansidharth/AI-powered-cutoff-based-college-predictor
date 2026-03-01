const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Smart Cutoff-Based College Predictor API is running",
    timestamp: new Date().toISOString(),
  });
};

module.exports = { getHealthStatus };
