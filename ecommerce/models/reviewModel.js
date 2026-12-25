const { query } = require("../config/database");

// Calls the create_review stored procedure
const createReview = async (memberId, productId, rating, reviewText) => {
  await query("CALL create_review($1, $2, $3, $4)", [memberId, productId, rating, reviewText]);
};

// Calls the get_reviews function
// updated_at is sent as text because config/database.js turns date values into empty objects
const getReviews = async (memberId) => {
  const result = await query(
    `SELECT review_id, product_id, product_name, rating, review_text,
            updated_at::text AS updated_at
     FROM get_reviews($1)`,
    [memberId]
  );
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

// Gets all reviews for one product, newest first, with the author's username
// (used by the product page to show reviews and their comments)
const getProductReviews = async (productId) => {
  const result = await query(
    `SELECT r.id AS review_id, r.member_id, m.username, r.rating, r.review_text,
            r.updated_at::text AS updated_at
     FROM review r
     JOIN member m ON r.member_id = m.id
     WHERE r.product_id = $1
     ORDER BY r.updated_at DESC`,
    [productId]
  );
  return result.rows;
};

module.exports = { createReview, getReviews, updateReview, deleteReview, getProductReviews };