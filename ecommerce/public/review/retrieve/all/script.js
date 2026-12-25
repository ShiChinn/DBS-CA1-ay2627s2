// TODO: Implement the necessary code to retrieve and
// display all reviews for a product, along with their comments.
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;
});

let myReviews = [];

// Load the logged-in member's reviews when the page opens
document.addEventListener("DOMContentLoaded", () => {
  loadReviews();
});

// Get the reviews from the server (which calls the get_reviews function)
async function loadReviews() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/review/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      myReviews = data.reviews;
      renderReviews();
    } else {
      showMessage(data.message, "error");
      document.getElementById("reviewList").innerHTML = "";
    }
  } catch (err) {
    showMessage("Failed to load reviews. Please try again.", "error");
    document.getElementById("reviewList").innerHTML = "";
  }
}

// Show each review as a card with Update and Delete buttons
function renderReviews() {
  const list = document.getElementById("reviewList");

  if (myReviews.length === 0) {
    list.innerHTML = `
      <div class="review-card">
        <p>You haven't written any reviews yet.</p>
        <br/>
        <a href="/product/retrieve" class="btn-primary">Browse Products</a>
      </div>`;
    return;
  }

  list.innerHTML = myReviews.map((r, index) => `
    <div class="review-card">
      <div class="review-product">${escapeHtml(r.productName)}</div>
      <div class="review-stars">Rating: ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
      <div class="review-text">Review Text: ${escapeHtml(r.reviewText)}</div>
      <div class="review-date">Last Updated: ${formatDateTime(r.updatedAt)}</div>
      <div class="review-actions">
        <button class="btn-primary" onclick="goToUpdate(${index})">Update</button>
        <button class="btn-danger" onclick="goToDelete(${index})">Delete</button>
      </div>
    </div>`).join("");
}

// Turns "2026-12-24 23:27:23.33" into a readable date and time, e.g. 24/12/2026, 11:27:23 pm
function formatDateTime(text) {
  return new Date(text.replace(" ", "T")).toLocaleString("en-SG");
}

// Remember the chosen review, then open the update page
function goToUpdate(index) {
  localStorage.setItem("selectedReview", JSON.stringify(myReviews[index]));
  window.location.href = "/review/update";
}

// Remember the chosen review, then open the delete page
function goToDelete(index) {
  localStorage.setItem("selectedReview", JSON.stringify(myReviews[index]));
  window.location.href = "/review/delete";
}

function showMessage(msg, type) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = `message ${type}`;
}

// Stops text like <script> in a review from running as code on the page
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}