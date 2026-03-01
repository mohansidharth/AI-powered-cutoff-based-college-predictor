const express = require("express");
const cors = require("cors");
const healthRoutes = require("./routes/healthRoutes");
const predictRoutes = require("./routes/predictRoutes");
const statsRoutes = require("./routes/statsRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", healthRoutes);
app.use("/api", predictRoutes);
app.use("/api", statsRoutes);

module.exports = app;
