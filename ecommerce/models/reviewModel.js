const { query } = require("../config/database");

// Calls the create_review stored procedure
const createReview = async (memberId, productId, rating, reviewText) => {
  await query("CALL create_review($1, $2, $3, $4)", [memberId, productId, rating, reviewText]);
};

// Calls the get_reviews function
const getReviews = async (memberId) => {
  const result = await query("SELECT * FROM get_reviews($1)", [memberId]);
  return result.rows;
};

// Calls the update_review stored procedure
const updateReview = async (reviewId, memberId, rating, reviewText) => {
  await query("CALL update_review($1, $2, $3, $4)", [reviewId, memberId, rating, reviewText]);
};

// Calls the delete_review stored procedure
const deleteReview = async (reviewId, memberId) => {
  await query("CALL delete_review($1, $2)", [reviewId, memberId]);
};

module.exports = { createReview, getReviews, updateReview, deleteReview };