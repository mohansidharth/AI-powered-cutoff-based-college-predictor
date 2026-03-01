import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { jsPDF } from "jspdf";
import "./App.css";

const API_BASE_URL = "http://localhost:5000/api";

const categoryOptions = ["OC", "BC", "MBC", "SC", "ST"];
const departmentOptions = [
  "CSE",
  "IT",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "AIDS",
  "AIML",
  "BIOTECH",
  "CHEMICAL",
  "AERO",
];
const chanceOptions = ["All", "High", "Medium", "Low"];
const collegeTypeOptions = ["All", "Govt", "Govt-Aided", "Private"];

const chanceOrder = {
  High: 1,
  Medium: 2,
  Low: 3,
};

function App() {
  const [formData, setFormData] = useState({
    cutoff: "",
    category: "BC",
    department: "CSE",
    district: "",
  });

  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [latestYear, setLatestYear] = useState(null);
  const [chanceFilter, setChanceFilter] = useState("All");
  const [collegeTypeFilter, setCollegeTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("score");
  const [isSorting, setIsSorting] = useState(false);
  const [isDownloadingReport, setIsDownloadingReport] = useState(false);
  const [stats, setStats] = useState({
    colleges: 0,
    years: 0,
    accuracy: 0,
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    setHasSearched(true);

    try {
      const payload = {
        cutoff: Number(formData.cutoff),
        category: formData.category,
        department: formData.department,
      };

      if (formData.district.trim()) {
        payload.district = formData.district.trim();
      }

      const response = await axios.post(`${API_BASE_URL}/predict`, payload);
      setResults(response.data.results || []);
      setLatestYear(response.data.latestYear || null);
    } catch (requestError) {
      setResults([]);
      setLatestYear(null);
      setError(
        requestError?.response?.data?.message ||
          "Failed to fetch predictions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      cutoff: "",
      category: "BC",
      department: "CSE",
      district: "",
    });
    setChanceFilter("All");
    setCollegeTypeFilter("All");
    setSortBy("score");
    setHasSearched(false);
    setError("");
    setResults([]);
    setLatestYear(null);
  };

  useEffect(() => {
    const fallbackTargets = {
      colleges: 250,
      years: 3,
      accuracy: 90,
    };

    let animationId;

    const animateTo = (targets) => {
      const durationMs = 1200;
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / durationMs, 1);

        setStats({
          colleges: Math.round(targets.colleges * progress),
          years: Math.round(targets.years * progress),
          accuracy: Math.round(targets.accuracy * progress),
        });

        if (progress < 1) {
          animationId = requestAnimationFrame(step);
        }
      };

      animationId = requestAnimationFrame(step);
    };

    const fetchStats = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/stats`);
        const apiStats = response?.data?.stats || {};

        animateTo({
          colleges: Number(apiStats.collegesAnalyzed || fallbackTargets.colleges),
          years: Number(apiStats.yearsOfData || fallbackTargets.years),
          accuracy: Number(apiStats.predictionAccuracy || fallbackTargets.accuracy),
        });
      } catch (error) {
        animateTo(fallbackTargets);
      }
    };

    fetchStats();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);

  useEffect(() => {
    if (!results.length) {
      return;
    }

    setIsSorting(true);
    const timer = setTimeout(() => {
      setIsSorting(false);
    }, 240);

    return () => clearTimeout(timer);
  }, [sortBy, chanceFilter, collegeTypeFilter, results.length]);

  const handleDownloadReport = async () => {
    if (!visibleResults.length) {
      return;
    }

    try {
      setIsDownloadingReport(true);
      const pdf = new jsPDF("p", "mm", "a4");
      const margin = 12;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const contentWidth = pageWidth - margin * 2;
      const pageHeight = pdf.internal.pageSize.getHeight();
      const predictionYear = latestYear ? latestYear + 1 : new Date().getFullYear();
      let cursorY = 14;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.text("Smart Cutoff Predictor - All Choices Report", margin, cursorY);

      cursorY += 8;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      pdf.text(
        `Prediction Year: ${predictionYear}   Department: ${formData.department}   Category: ${formData.category}`,
        margin,
        cursorY
      );
      cursorY += 6;
      pdf.text(`Total Choices: ${visibleResults.length}`, margin, cursorY);

      cursorY += 6;
      pdf.setDrawColor(220, 220, 220);
      pdf.line(margin, cursorY, margin + contentWidth, cursorY);

      cursorY += 6;
      const tableTop = cursorY;
      const tableHeight = pageHeight - tableTop - 14;
      const headerHeight = 6;
      const availableRowsHeight = Math.max(10, tableHeight - headerHeight);
      const rowHeight = Math.max(3.8, Math.min(6.2, availableRowsHeight / visibleResults.length));

      const columns = [
        { title: "#", width: 8 },
        { title: "College", width: 56 },
        { title: "Type", width: 18 },
        { title: "Req", width: 12 },
        { title: "Conf", width: 12 },
        { title: "Trend", width: 16 },
        { title: "Growth/Yr", width: 18 },
        { title: "Score", width: 12 },
      ];

      const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
      const scale = contentWidth / tableWidth;
      const scaledColumns = columns.map((column) => ({
        ...column,
        width: column.width * scale,
      }));

      pdf.setFillColor(243, 240, 255);
      pdf.setDrawColor(225, 225, 225);
      pdf.rect(margin, cursorY, contentWidth, headerHeight, "FD");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8.3);

      let headerX = margin + 1.5;
      scaledColumns.forEach((column) => {
        pdf.text(column.title, headerX, cursorY + 4.2);
        headerX += column.width;
      });

      cursorY += headerHeight;
      const maxRows = Math.floor(availableRowsHeight / rowHeight);
      const rowsToRender = visibleResults.slice(0, maxRows);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);

      rowsToRender.forEach((item, index) => {
        const lineY = cursorY + index * rowHeight;
        const trend = getTrendInsights(item.cutoffTrend);
        const sortedTrend = [...(item.cutoffTrend || [])].sort((a, b) => a.year - b.year);
        const growthPerYear =
          sortedTrend.length >= 2
            ? (sortedTrend[sortedTrend.length - 1].cutoffMark - sortedTrend[0].cutoffMark) /
              (sortedTrend[sortedTrend.length - 1].year - sortedTrend[0].year || 1)
            : 0;
        const predictedCutoff = item.requiredCutoff ?? item.lastYearCutoff;
        const confidence = item.admissionProbability ?? 0;
        const values = [
          String(index + 1),
          item.college,
          item.collegeType,
          Number(predictedCutoff).toFixed(1),
          `${Math.round(confidence)}%`,
          trend.label,
          `${growthPerYear > 0 ? "+" : ""}${growthPerYear.toFixed(1)}`,
          `${item.collegeScore}`,
        ];

        if (index % 2 === 0) {
          pdf.setFillColor(250, 250, 252);
          pdf.rect(margin, lineY, contentWidth, rowHeight, "F");
        }

        let valueX = margin + 1.2;
        values.forEach((value, valueIndex) => {
          const currentWidth = scaledColumns[valueIndex].width;
          const maxTextWidth = Math.max(3, currentWidth - 1.8);
          const text = pdf.splitTextToSize(String(value), maxTextWidth)[0] || "";
          pdf.text(text, valueX, lineY + Math.min(rowHeight - 0.9, 2.9));
          valueX += currentWidth;
        });

        pdf.setDrawColor(236, 236, 236);
        pdf.line(margin, lineY + rowHeight, margin + contentWidth, lineY + rowHeight);
      });

      cursorY += rowsToRender.length * rowHeight + 3;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(90, 90, 90);
      const note =
        rowsToRender.length < visibleResults.length
          ? `Note: Showing ${rowsToRender.length}/${visibleResults.length} rows to keep single-page format.`
          : "Generated by Smart Cutoff-Based College Predictor";
      pdf.text(note, margin, Math.min(cursorY, pageHeight - 6));

      const now = new Date();
      const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(now.getDate()).padStart(2, "0")}`;

      pdf.save(`smart-cutoff-report-${datePart}.pdf`);
    } catch (downloadError) {
      setError("Failed to download PDF report. Please try again.");
    } finally {
      setIsDownloadingReport(false);
    }
  };

  const visibleResults = useMemo(() => {
    let filteredResults = [...results];

    if (chanceFilter !== "All") {
      filteredResults = filteredResults.filter(
        (item) => item.chance === chanceFilter
      );
    }

    if (collegeTypeFilter !== "All") {
      filteredResults = filteredResults.filter(
        (item) => item.collegeType === collegeTypeFilter
      );
    }

    filteredResults.sort((a, b) => {
      if (sortBy === "college") {
        return a.college.localeCompare(b.college);
      }

      if (sortBy === "cutoff") {
        return (b.requiredCutoff ?? b.lastYearCutoff) - (a.requiredCutoff ?? a.lastYearCutoff);
      }

      if (sortBy === "score") {
        return b.collegeScore - a.collegeScore;
      }

      return chanceOrder[a.chance] - chanceOrder[b.chance];
    });

    return filteredResults;
  }, [results, chanceFilter, collegeTypeFilter, sortBy]);

  const getChanceClass = (chance) => {
    if (chance === "High") return "chance high";
    if (chance === "Medium") return "chance medium";
    return "chance low";
  };

  const getTypeClass = (collegeType) => {
    if (collegeType === "Govt") return "typeBadge govt";
    if (collegeType === "Govt-Aided") return "typeBadge aided";
    return "typeBadge private";
  };

  const getTrendArrow = (trend) => {
    if (trend === "Up") return "↑";
    if (trend === "Down") return "↓";
    return "→";
  };

  const getTrendClass = (trend) => {
    if (trend === "Up") return "trend up";
    if (trend === "Down") return "trend down";
    return "trend stable";
  };

  const getComparisonData = (item) => {
    const fallbackInput = Number(formData.cutoff || 0);
    const requiredCutoff = item.requiredCutoff ?? item.lastYearCutoff;
    const userCutoff = Number((requiredCutoff + (item.cutoffDifference ?? 0)).toFixed(1));

    const safeUserCutoff = Number.isNaN(userCutoff) ? fallbackInput : userCutoff;
    const userPercent = Math.max(0, Math.min(100, (safeUserCutoff / 200) * 100));
    const targetPercent = Math.max(0, Math.min(100, (requiredCutoff / 200) * 100));

    return {
      userCutoff: safeUserCutoff,
      userPercent,
      targetPercent,
    };
  };

  const getCollegeInitials = (name) => {
    if (!name) return "CLG";

    const words = name
      .split(" ")
      .map((word) => word.trim())
      .filter(Boolean);

    const initials = words.slice(0, 2).map((word) => word[0]).join("");
    return initials.toUpperCase();
  };

  const hasLogoExtension = (value) => {
    return /\.(png|jpg|jpeg|svg|webp)$/i.test(value || "");
  };

  const getProbabilityClass = (value) => {
    if (value >= 75) return "probabilityValue high";
    if (value >= 40) return "probabilityValue medium";
    return "probabilityValue low";
  };

  const getTrendChartModel = (trendData) => {
    if (!trendData || trendData.length === 0) {
      return null;
    }

    const width = 180;
    const height = 64;
    const padding = 8;
    const marks = trendData.map((point) => point.cutoffMark);
    const minMark = Math.min(...marks);
    const maxMark = Math.max(...marks);

    const points = trendData.map((point, index) => {
      const x =
        trendData.length === 1
          ? width / 2
          : padding +
            (index * (width - padding * 2)) / (trendData.length - 1);

      const y =
        maxMark === minMark
          ? height / 2
          : padding +
            ((maxMark - point.cutoffMark) * (height - padding * 2)) /
              (maxMark - minMark);

      return { x, y, ...point };
    });

    return {
      width,
      height,
      polyline: points.map((point) => `${point.x},${point.y}`).join(" "),
      points,
    };
  };

  const getTrendInsights = (trendData) => {
    if (!trendData || trendData.length < 2) {
      return {
        label: "Stable",
        className: "stable",
        growthPercent: "0.0",
      };
    }

    const sorted = [...trendData].sort((a, b) => a.year - b.year);
    const first = sorted[0].cutoffMark;
    const last = sorted[sorted.length - 1].cutoffMark;
    const difference = last - first;
    const growthPercent =
      first > 0 ? Number(((difference / first) * 100).toFixed(1)) : 0;

    if (difference > 0.2) {
      return {
        label: "Increasing",
        className: "up",
        growthPercent: growthPercent.toFixed(1),
      };
    }

    if (difference < -0.2) {
      return {
        label: "Decreasing",
        className: "down",
        growthPercent: growthPercent.toFixed(1),
      };
    }

    return {
      label: "Stable",
      className: "stable",
      growthPercent: growthPercent.toFixed(1),
    };
  };

  return (
    <main className="page">
      <div className="bgShapes" aria-hidden="true">
        <span className="shape shapeOne" />
        <span className="shape shapeTwo" />
        <span className="shape shapeThree" />
      </div>

      <header className="hero">
        <div className="heroTitleRow">
          <span className="heroStar" aria-hidden="true">★</span>
          <h1 className="heroTitle">Smart Cutoff-Based College Predictor</h1>
          <span className="heroStar" aria-hidden="true">★</span>
        </div>
        <p className="heroSubtitle">
          AI recommendation platform to shortlist colleges using cutoff,
          category, department, and district signals.
        </p>
      </header>

      <section className="formCard">
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Cutoff Mark
            <input
              type="number"
              step="0.1"
              min="0"
              max="200"
              name="cutoff"
              value={formData.cutoff}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Category
            <select name="category" value={formData.category} onChange={handleChange}>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label>
            Department
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
            >
              {departmentOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label>
            District (Optional)
            <input
              type="text"
              name="district"
              value={formData.district}
              onChange={handleChange}
              placeholder="e.g. Chennai"
            />
          </label>

          <div className="formActions">
            <button type="submit" disabled={loading}>
              {loading ? "Predicting..." : "Predict Colleges"}
            </button>
            <button
              type="button"
              className="resetButton"
              onClick={handleReset}
              disabled={loading}
            >
              Reset
            </button>
          </div>

          {loading ? (
            <div className="loadingWrap" role="status" aria-live="polite">
              <span className="spinner" />
              <span>Fetching predictions...</span>
            </div>
          ) : null}
        </form>
      </section>

      <section className="statsSection" aria-label="Project highlights">
        <article className="statCard">
          <p className="statValue">{stats.colleges}+ Colleges Analyzed</p>
          <p className="statLabel">Comprehensive college coverage across districts</p>
        </article>
        <article className="statCard">
          <p className="statValue">{stats.years} Years Cutoff Data</p>
          <p className="statLabel">Trend-aware insights using historical cutoffs</p>
        </article>
        <article className="statCard">
          <p className="statValue">{stats.accuracy}% Prediction Accuracy</p>
          <p className="statLabel">Probability-driven ranking for better choice filling</p>
        </article>
      </section>

      <section className="howItWorksSection" aria-label="How It Works">
        <h2>How It Works</h2>
        <div className="stepsGrid">
          <article className="stepCard">
            <span className="stepNumber">01</span>
            <h3>Enter Cutoff</h3>
            <p>Provide cutoff mark, category, department, and optional district.</p>
          </article>
          <article className="stepCard">
            <span className="stepNumber">02</span>
            <h3>AI Analyzes Trends</h3>
            <p>System compares 5-year cutoff patterns and college quality indicators.</p>
          </article>
          <article className="stepCard">
            <span className="stepNumber">03</span>
            <h3>Get Smart Chance Prediction</h3>
            <p>Receive ranked colleges with chance level, score, and trend chart.</p>
          </article>
        </div>
      </section>

      {error ? <p className="error">{error}</p> : null}

      {hasSearched && !loading && !error && results.length === 0 ? (
        <p className="emptyState">
          No colleges found for this combination. Try changing district, category, or
          cutoff.
        </p>
      ) : null}

      {loading ? (
        <section className="resultsSection resultsFadeIn">
          <div className="resultsHeader">
            <h2>Preparing smart recommendations...</h2>
          </div>
          <div className="cardsGrid">
            {[1, 2, 3].map((item) => (
              <article className="collegeCard skeletonCard" key={`skeleton-${item}`}>
                <div className="skeletonLine w70" />
                <div className="skeletonLine w45" />
                <div className="skeletonLine w55" />
                <div className="skeletonBar" />
                <div className="skeletonLine w60" />
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {!loading && results.length > 0 ? (
        <section className="resultsSection resultsFadeIn">
          <div className="resultsHeader">
            <h2>Results {latestYear ? `(Based on ${latestYear})` : ""}</h2>

            <div className="controls">
              <label>
                Chance Filter
                <select
                  className="controlSelect"
                  value={chanceFilter}
                  onChange={(event) => setChanceFilter(event.target.value)}
                >
                  {chanceOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                College Type
                <select
                  className="controlSelect"
                  value={collegeTypeFilter}
                  onChange={(event) => setCollegeTypeFilter(event.target.value)}
                >
                  {collegeTypeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Sort By
                <select
                  className="controlSelect"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="score">College Score</option>
                  <option value="chance">Chance</option>
                  <option value="cutoff">Last Year Cutoff</option>
                  <option value="college">College Name</option>
                </select>
              </label>

              <button
                type="button"
                className="downloadButton"
                onClick={handleDownloadReport}
                disabled={isDownloadingReport}
              >
                {isDownloadingReport ? "Preparing PDF..." : "Download PDF Report"}
              </button>
            </div>
          </div>

          <div className="cardsWrap">
            {visibleResults.length === 0 ? (
              <p className="emptyState">No rows match the current filter/sort.</p>
            ) : (
              <div className={`cardsGrid ${isSorting ? "sorting" : ""}`}>
                {visibleResults.map((item) => {
                  const comparison = getComparisonData(item);
                  const chart = getTrendChartModel(item.cutoffTrend);
                  const trendInsights = getTrendInsights(item.cutoffTrend);

                  return (
                    <article
                      className={`collegeCard elevation-${item.chance.toLowerCase()}`}
                      key={`${item.college}-${item.category}-${item.department}`}
                    >
                      <div className="cardTop">
                        <div className="collegeIdentity">
                          {item.collegeLogo ? (
                            hasLogoExtension(item.collegeLogo) ? (
                              <img
                                src={item.collegeLogo}
                                alt={`${item.college} logo`}
                                className="collegeLogo"
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                  const fallback = event.currentTarget.nextElementSibling;
                                  if (fallback) {
                                    fallback.style.display = "inline-flex";
                                  }
                                }}
                              />
                            ) : (
                              <picture>
                                <source srcSet={`${item.collegeLogo}.svg`} type="image/svg+xml" />
                                <source srcSet={`${item.collegeLogo}.webp`} type="image/webp" />
                                <source srcSet={`${item.collegeLogo}.png`} type="image/png" />
                                <source srcSet={`${item.collegeLogo}.jpg`} type="image/jpeg" />
                                <img
                                  src={`${item.collegeLogo}.jpeg`}
                                  alt={`${item.college} logo`}
                                  className="collegeLogo"
                                  loading="lazy"
                                  onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                    const fallback = event.currentTarget.parentElement?.nextElementSibling;
                                    if (fallback) {
                                      fallback.style.display = "inline-flex";
                                    }
                                  }}
                                />
                              </picture>
                            )
                          ) : null}
                          <span
                            className="collegeLogoFallback"
                            style={{ display: item.collegeLogo ? "none" : "inline-flex" }}
                            aria-hidden="true"
                          >
                            {getCollegeInitials(item.college)}
                          </span>
                          <h3 className="collegeName">{item.college}</h3>
                        </div>
                        <div className="badges">
                          <span className={getTypeClass(item.collegeType)}>
                            {item.collegeType}
                          </span>
                          <span className={getChanceClass(item.chance)}>{item.chance}</span>
                        </div>
                      </div>

                      <p className="cardMeta">
                        {item.district} • {item.department} • {item.category}
                      </p>

                      <div className="probabilityRow">
                        <span className="probabilityLabel">Admission Probability</span>
                        <span className={getProbabilityClass(item.admissionProbability)}>
                          {item.admissionProbability}%
                        </span>
                      </div>

                      <div className="qualityGrid">
                        <div className="qualityItem">
                          <span className="label">Placement Rating</span>
                          <strong>{item.placementRating}/10</strong>
                        </div>
                        <div className="qualityItem">
                          <span className="label">NAAC Grade</span>
                          <strong>{item.naacGrade}</strong>
                        </div>
                        <div className="qualityItem">
                          <span className="label">College Score</span>
                          <strong className="collegeScoreValue">{item.collegeScore}/100</strong>
                        </div>
                      </div>

                      <div className="cardRow">
                        <span className="label">Projected Required Cutoff</span>
                        <strong>{item.requiredCutoff ?? item.lastYearCutoff}</strong>
                      </div>

                      <div className="cardRow">
                        <span className="label">Last Year Cutoff</span>
                        <strong>{item.lastYearCutoff}</strong>
                      </div>

                      <div className="cardRow">
                        <span className="label">Trend</span>
                        <span className={getTrendClass(item.trend)}>
                          {getTrendArrow(item.trend)} {item.trend}
                        </span>
                      </div>

                      <div className="comparisonBlock">
                        <div className="comparisonHeader">
                          <span>Your Cutoff: {comparison.userCutoff}</span>
                          <span>Required: {item.requiredCutoff ?? item.lastYearCutoff}</span>
                        </div>
                        <div className="comparisonBarTrack">
                          <div
                            className="comparisonBarFill"
                            style={{ width: `${comparison.userPercent}%` }}
                          />
                          <span
                            className="comparisonTarget"
                            style={{ left: `${comparison.targetPercent}%` }}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="trendChartBlock">
                        <p className="trendChartTitle">5-Year Cutoff Trend</p>
                        <div className="trendSummary">
                          <span className={`trendPill ${trendInsights.className}`}>
                            {trendInsights.label}
                          </span>
                          <span className={`growthValue ${trendInsights.className}`}>
                            {Number(trendInsights.growthPercent) > 0 ? "+" : ""}
                            {trendInsights.growthPercent}%
                          </span>
                        </div>
                        {chart ? (
                          <>
                            <svg
                              className="trendChart"
                              viewBox={`0 0 ${chart.width} ${chart.height}`}
                              role="img"
                              aria-label="5 year cutoff trend chart"
                            >
                              <polyline
                                points={chart.polyline}
                                className="trendLine"
                              />
                              {chart.points.map((point) => (
                                <circle
                                  key={`${item.college}-${point.year}`}
                                  cx={point.x}
                                  cy={point.y}
                                  r="3"
                                  className="trendDot"
                                />
                              ))}
                            </svg>
                            <div className="trendLabels">
                              {chart.points.map((point) => (
                                <span key={`${item.college}-label-${point.year}`}>
                                  {point.year}: {point.cutoffMark}
                                </span>
                              ))}
                            </div>
                          </>
                        ) : (
                          <p className="trendEmpty">No trend data available.</p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : null}
    </main>
  );
}

export default App;
