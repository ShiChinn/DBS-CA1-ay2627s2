const commentModel = require("../models/commentModel");

// Errors raised by our stored procedures (RAISE EXCEPTION) have code P0001.
// Send their message to the page; anything else is a server error.
const handleError = (err, res) => {
  if (err.code === "P0001") {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Server error." });
};

const createComment = async (req, res) => {
  try {
    const memberId = req.user.id; // from the login token, not the page
    const { reviewId, parentCommentId, commentText } = req.body;
    await commentModel.createComment(reviewId, memberId, parentCommentId || null, commentText);
    res.status(201).json({ success: true, message: "Comment created successfully." });
  } catch (err) {
    handleError(err, res);
  }
};

const getComments = async (req, res) => {
  try {
    const comments = await commentModel.getComments(req.params.reviewId);
    res.json({ success: true, comments });
  } catch (err) {
    handleError(err, res);
  }
};

const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.body;
    await commentModel.deleteComment(commentId, req.user.id);
    res.json({ success: true, message: "Comment deleted successfully." });
  } catch (err) {
    handleError(err, res);
  }
};

module.exports = { createComment, getComments, deleteComment };