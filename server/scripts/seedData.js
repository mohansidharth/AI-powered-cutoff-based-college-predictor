require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const College = require("../models/College");
const Cutoff = require("../models/Cutoff");

const colleges = [
  { name: "College of Engineering, Guindy", district: "Chennai", type: "Govt", placementRating: 9.6, naacGrade: "A++" },
  { name: "PSG College of Technology", district: "Coimbatore", type: "Govt-Aided", placementRating: 9.4, naacGrade: "A++" },
  { name: "Thiagarajar College of Engineering", district: "Madurai", type: "Govt-Aided", placementRating: 8.8, naacGrade: "A+" },
  { name: "Government College of Technology", district: "Coimbatore", type: "Govt", placementRating: 8.9, naacGrade: "A+" },
  { name: "MIT Campus, Anna University", district: "Chennai", type: "Govt", placementRating: 9.2, naacGrade: "A++" },
  { name: "Kumaraguru College of Technology", district: "Coimbatore", type: "Private", placementRating: 8.6, naacGrade: "A+" },
  { name: "Sri Sivasubramaniya Nadar College", district: "Chennai", type: "Private", placementRating: 8.7, naacGrade: "A+" },
  { name: "Velammal Engineering College", district: "Chennai", type: "Private", placementRating: 8.0, naacGrade: "A" },
  { name: "Bannari Amman Institute of Technology", district: "Erode", type: "Private", placementRating: 8.4, naacGrade: "A+" },
  { name: "Government College of Engineering", district: "Salem", type: "Govt", placementRating: 7.8, naacGrade: "A" },
  { name: "Kongu Engineering College", district: "Erode", type: "Private", placementRating: 8.5, naacGrade: "A+" },
  { name: "Coimbatore Institute of Technology", district: "Coimbatore", type: "Govt-Aided", placementRating: 8.9, naacGrade: "A+" },
  { name: "Rajalakshmi Engineering College", district: "Chennai", type: "Private", placementRating: 8.1, naacGrade: "A" },
  { name: "St. Joseph's College of Engineering", district: "Chennai", type: "Private", placementRating: 8.0, naacGrade: "A" },
  { name: "Sri Krishna College of Engineering", district: "Coimbatore", type: "Private", placementRating: 8.3, naacGrade: "A+" },
  { name: "Mepco Schlenk Engineering College", district: "Virudhunagar", type: "Private", placementRating: 7.9, naacGrade: "A" },
  { name: "Karpagam College of Engineering", district: "Coimbatore", type: "Private", placementRating: 7.6, naacGrade: "A" },
  { name: "Government College of Engineering", district: "Tirunelveli", type: "Govt", placementRating: 7.7, naacGrade: "A" },
  { name: "Panimalar Engineering College", district: "Chennai", type: "Private", placementRating: 7.5, naacGrade: "A" },
  { name: "Sona College of Technology", district: "Salem", type: "Private", placementRating: 8.2, naacGrade: "A+" },
  { name: "Kalasalingam Academy", district: "Virudhunagar", type: "Private", placementRating: 7.8, naacGrade: "A" },
  { name: "PSNA College of Engineering", district: "Dindigul", type: "Private", placementRating: 7.4, naacGrade: "B++" },
  { name: "Vel Tech Rangarajan Dr. Sagunthala R&D Institute", district: "Chennai", type: "Private", placementRating: 8.1, naacGrade: "A+" },
  { name: "Easwari Engineering College", district: "Chennai", type: "Private", placementRating: 7.9, naacGrade: "A" },
  { name: "Sairam Engineering College", district: "Chennai", type: "Private", placementRating: 8.0, naacGrade: "A+" },
  { name: "Chennai Institute of Technology", district: "Chennai", type: "Private", placementRating: 8.8, naacGrade: "A+" },
  { name: "RMK Engineering College", district: "Tiruvallur", type: "Private", placementRating: 8.5, naacGrade: "A+" },
  { name: "RMD Engineering College", district: "Tiruvallur", type: "Private", placementRating: 8.2, naacGrade: "A" },
  { name: "Sri Venkateswara College of Engineering", district: "Kanchipuram", type: "Private", placementRating: 8.4, naacGrade: "A+" },
  { name: "Jerusalem College of Engineering", district: "Chennai", type: "Private", placementRating: 7.3, naacGrade: "A" },
  { name: "Adhiyamaan College of Engineering", district: "Krishnagiri", type: "Private", placementRating: 7.2, naacGrade: "A" },
  { name: "M. Kumarasamy College of Engineering", district: "Karur", type: "Private", placementRating: 7.4, naacGrade: "A" },
  { name: "KSR College of Engineering", district: "Namakkal", type: "Private", placementRating: 7.5, naacGrade: "A" },
  { name: "Info Institute of Engineering", district: "Coimbatore", type: "Private", placementRating: 6.9, naacGrade: "B++" },
  { name: "SNS College of Technology", district: "Coimbatore", type: "Private", placementRating: 7.8, naacGrade: "A" },
  { name: "Hindusthan College of Engineering and Technology", district: "Coimbatore", type: "Private", placementRating: 7.9, naacGrade: "A+" },
  { name: "KPR Institute of Engineering and Technology", district: "Coimbatore", type: "Private", placementRating: 8.3, naacGrade: "A+" },
  { name: "Nandha Engineering College", district: "Erode", type: "Private", placementRating: 7.4, naacGrade: "A" },
  { name: "Mahendra Engineering College", district: "Namakkal", type: "Private", placementRating: 7.1, naacGrade: "B++" },
  { name: "P.A. College of Engineering and Technology", district: "Pollachi", type: "Private", placementRating: 6.8, naacGrade: "B++" },
  { name: "Annamalai University Faculty of Engineering", district: "Cuddalore", type: "Govt", placementRating: 7.6, naacGrade: "A+" },
  { name: "University College of Engineering Tindivanam", district: "Villupuram", type: "Govt", placementRating: 7.0, naacGrade: "A" },
  { name: "University College of Engineering Nagercoil", district: "Kanyakumari", type: "Govt", placementRating: 7.1, naacGrade: "A" },
  { name: "Government College of Engineering Bargur", district: "Krishnagiri", type: "Govt", placementRating: 7.2, naacGrade: "A" },
  { name: "Government College of Engineering Srirangam", district: "Tiruchirappalli", type: "Govt", placementRating: 7.3, naacGrade: "A" },
  { name: "Mookambigai College of Engineering", district: "Pudukkottai", type: "Private", placementRating: 6.9, naacGrade: "B++" },
  { name: "KIT-Kalaignarkarunanidhi Institute of Technology", district: "Coimbatore", type: "Private", placementRating: 7.3, naacGrade: "A" },
  { name: "Dhanalakshmi Srinivasan College of Engineering", district: "Perambalur", type: "Private", placementRating: 7.0, naacGrade: "A" },
  { name: "M.A.M College of Engineering", district: "Tiruchirappalli", type: "Private", placementRating: 6.8, naacGrade: "B++" },
];

const departments = [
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
const categories = ["OC", "BC", "MBC", "SC", "ST"];
const years = [2021, 2022, 2023, 2024, 2025];

const departmentBase = {
  CSE: 190,
  IT: 188,
  ECE: 184,
  EEE: 179,
  MECH: 171,
  CIVIL: 168,
  AIDS: 187,
  AIML: 186,
  BIOTECH: 162,
  CHEMICAL: 164,
  AERO: 172,
};

const categoryAdjustment = {
  OC: 0,
  BC: -1,
  MBC: -2,
  SC: -4,
  ST: -6,
};

const yearAdjustment = {
  2021: -4,
  2022: -3,
  2023: -2,
  2024: -1,
  2025: 0,
};

const eliteCollegeBoost = {
  "College of Engineering, Guindy": 3,
  "PSG College of Technology": 2.8,
  "MIT Campus, Anna University": 2.6,
  "Thiagarajar College of Engineering": 2.3,
  "Government College of Technology": 2,
  "Coimbatore Institute of Technology": 2,
};

const getCollegeRankAdjustment = (index) => {
  if (index <= 4) return 6;
  if (index <= 12) return 3.5;
  if (index <= 24) return 1;
  if (index <= 38) return -2.5;
  return -5;
};

const toLogoSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
};

const withGeneratedLogo = (college) => {
  const logoSlug = toLogoSlug(college.name);
  return {
    ...college,
    logoPath: `/logos/${logoSlug}`,
    logoUrl: "",
  };
};

const seedData = async () => {
  try {
    await connectDB();

    await Cutoff.deleteMany({});
    await College.deleteMany({});

    const collegesWithLogos = colleges.map(withGeneratedLogo);

    const insertedColleges = await College.insertMany(collegesWithLogos);

    const cutoffDocs = [];

    insertedColleges.forEach((college, index) => {
      const rankAdjustment = getCollegeRankAdjustment(index);
      const collegeBoost = eliteCollegeBoost[college.name] || 0;

      departments.forEach((department) => {
        categories.forEach((category) => {
          years.forEach((year) => {
            let computedCutoff =
              departmentBase[department] +
              categoryAdjustment[category] +
              yearAdjustment[year] +
              rankAdjustment +
              collegeBoost;

            computedCutoff = Math.max(120, Math.min(200, Number(computedCutoff.toFixed(1))));

            cutoffDocs.push({
              collegeId: college._id,
              department,
              category,
              year,
              cutoffMark: computedCutoff,
            });
          });
        });
      });
    });

    await Cutoff.insertMany(cutoffDocs);

    console.log("Seed completed successfully");
    console.log(`Colleges inserted: ${insertedColleges.length}`);
    console.log(`Cutoff rows inserted: ${cutoffDocs.length}`);

    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
};

seedData();
