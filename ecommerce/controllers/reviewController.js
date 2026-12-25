const reviewModel = require("../models/reviewModel");

// Errors raised by our stored procedures (RAISE EXCEPTION) have code P0001.
// Send their message to the page; anything else is a server error.
const handleError = (err, res) => {
  if (err.code === "P0001") {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Server error." });
};

const createReview = async (req, res) => {
  try {
    const memberId = req.user.id; // from the login token, not the page
    const { productId, rating, reviewText } = req.body;
    await reviewModel.createReview(memberId, productId, rating, reviewText);
    res.status(201).json({ success: true, message: "Review created successfully." });
  } catch (err) {
    handleError(err, res);
  }
};

const getReviews = async (req, res) => {
  try {
    const reviews = await reviewModel.getReviews(req.user.id);
    res.json({ success: true, reviews });
  } catch (err) {
    handleError(err, res);
  }
};

const updateReview = async (req, res) => {
  try {
    const { reviewId, rating, reviewText } = req.body;
    await reviewModel.updateReview(reviewId, req.user.id, rating, reviewText);
    res.json({ success: true, message: "Review updated successfully." });
  } catch (err) {
    handleError(err, res);
  }
};

const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.body;
    await reviewModel.deleteReview(reviewId, req.user.id);
    res.json({ success: true, message: "Review deleted successfully." });
  } catch (err) {
    handleError(err, res);
  }
};

const getProductReviews = async (req, res) => {
  try {
    const reviews = await reviewModel.getProductReviews(req.params.productId);
    res.json({ success: true, reviews });
  } catch (err) {
    handleError(err, res);
  }
};

module.exports = { createReview, getReviews, updateReview, deleteReview, getProductReviews };