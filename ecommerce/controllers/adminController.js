const adminModel = require("../models/adminModel");

// Errors raised by our database function (RAISE EXCEPTION) have code P0001.
// Send their message to the page; anything else is a server error.
const handleError = (err, res) => {
  if (err.code === "P0001") {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Server error." });
};

// An empty filter from the page ("") is sent to the database as NULL, meaning "all"
const nullIfEmpty = (value) => {
  if (value === undefined || value === "") {
    return null;
  }
  return value;
};

const getSaleOrderSummary = async (req, res) => {
  try {
    const filters = {
      startDate: nullIfEmpty(req.query.startDate),
      endDate: nullIfEmpty(req.query.endDate),
      productType: nullIfEmpty(req.query.productType),
      gender: nullIfEmpty(req.query.gender),
      status: nullIfEmpty(req.query.status),
      minAge: nullIfEmpty(req.query.minAge),
      maxAge: nullIfEmpty(req.query.maxAge),
      sortBy: nullIfEmpty(req.query.sortBy),
    };
    const data = await adminModel.getSaleOrderSummary(filters);
    res.json({ success: true, data });
  } catch (err) {
    handleError(err, res);
  }
};

module.exports = { getSaleOrderSummary };