const express = require("express");
const { getProjectStats } = require("../controllers/statsController");

const router = express.Router();

router.get("/stats", getProjectStats);

module.exports = router;
