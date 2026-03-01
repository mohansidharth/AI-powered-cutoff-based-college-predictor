const express = require("express");
const { predictColleges } = require("../controllers/predictController");

const router = express.Router();

router.post("/predict", predictColleges);

module.exports = router;
