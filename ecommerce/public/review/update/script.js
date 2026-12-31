// TODO: Implement the code for the review update functionality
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

// Fill the form with the review chosen on the My Reviews page
document.addEventListener("DOMContentLoaded", () => {
  selectedReview = JSON.parse(localStorage.getItem("selectedReview"));
  if (!selectedReview) {
    showMessage("No review selected. Please choose one from My Reviews.", "error");
    document.getElementById("updateForm").style.display = "none";
    return;
  }
  document.getElementById("productName").value = selectedReview.productName;
  document.getElementById("rating").value = selectedReview.rating;
  document.getElementById("reviewText").value = selectedReview.reviewText;
  document.getElementById("updateForm").addEventListener("submit", updateReview);
});

// Send the changes to the server; the update_review procedure does all the checks
async function updateReview(e) {
  e.preventDefault();
  const token = localStorage.getItem("token");
  const rating = document.getElementById("rating").value;
  const reviewText = document.getElementById("reviewText").value;

  // Nothing picked is sent as null, so the procedure gives its own error message
  let ratingValue = null;
  if (rating !== "") {
    ratingValue = Number(rating);
  }

  try {
    const res = await fetch("/api/review/update", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        reviewId: selectedReview.reviewId,
        rating: ratingValue,
        reviewText,
      }),
    });
    const data = await res.json();
    if (data.success) {
      showMessage(data.message, "success");
      localStorage.removeItem("selectedReview");
      setTimeout(() => (window.location.href = "/review/retrieve/all"), 1200);
    } else {
      showMessage(data.message, "error");  // e.g. the procedure's error message
    }
  } catch (err) {
    showMessage("Cannot connect to server. Please try again.", "error");
  }
}

function showMessage(msg, type) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}