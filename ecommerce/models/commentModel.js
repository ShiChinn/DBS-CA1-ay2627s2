const { query } = require("../config/database");

// Calls the create_comment stored procedure
// parentCommentId is null for a top-level comment, or a comment id for a reply
const createComment = async (reviewId, memberId, parentCommentId, commentText) => {
  await query("CALL create_comment($1, $2, $3, $4)", [reviewId, memberId, parentCommentId, commentText]);
};

// Calls the get_comments function
// created_at is sent as text because config/database.js turns date values into empty objects
const getComments = async (reviewId) => {
  const result = await query(
    `SELECT comment_id, review_id, parent_comment_id, member_id, username, comment_text,
            created_at::text AS created_at
     FROM get_comments($1)`,
    [reviewId]
  );
  return result.rows;
};

// Calls the delete_comment stored procedure
const deleteComment = async (commentId, memberId) => {
  await query("CALL delete_comment($1, $2)", [commentId, memberId]);
};

module.exports = { createComment, getComments, deleteComment };