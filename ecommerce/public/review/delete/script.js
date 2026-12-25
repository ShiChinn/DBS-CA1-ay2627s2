// TODO: Implement the code to delete a review and its associated comments
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;
});

let selectedReview = null;

// Show the review chosen on the My Reviews page
document.addEventListener("DOMContentLoaded", () => {
  selectedReview = JSON.parse(localStorage.getItem("selectedReview"));
  if (!selectedReview) {
    showMessage("No review selected. Please choose one from My Reviews.", "error");
    document.getElementById("deleteActions").style.display = "none";
    return;
  }
  const r = selectedReview;
  document.getElementById("reviewDetails").innerHTML = `
    <div class="review-product">${escapeHtml(r.productName)}</div>
    <div class="review-stars">Rating: ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
    <div class="review-text">Review Text: ${escapeHtml(r.reviewText)}</div>
    <div class="review-date">Last Updated: ${formatDateTime(r.updatedAt)}</div>
    <p><strong>Are you sure you want to delete this review?</strong></p>
    <br/>`;
});

// Ask the server to delete the review; delete_review checks it is yours,
// and its comments are removed by ON DELETE CASCADE
async function deleteReview() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/review/delete", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reviewId: selectedReview.reviewId }),
    });
    const data = await res.json();
    if (data.success) {
      showMessage(data.message, "success");
      document.getElementById("deleteActions").style.display = "none";
      localStorage.removeItem("selectedReview");
      setTimeout(() => (window.location.href = "/review/retrieve/all"), 1200);
    } else {
      showMessage(data.message, "error");
    }
  } catch (err) {
    showMessage("Cannot connect to server. Please try again.", "error");
  }
}

function formatDateTime(text) {
  return new Date(text.replace(" ", "T")).toLocaleString("en-SG");
}

function showMessage(msg, type) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = `message ${type}`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}