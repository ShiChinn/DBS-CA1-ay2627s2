// TODO: Implement the necessary code for create review functionality

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;
});

// Load the product list and set up the form when the page opens
document.addEventListener("DOMContentLoaded", () => {
  loadProductOptions();
  document.getElementById("reviewForm").addEventListener("submit", createReview);
});

// Fill the Product dropdown; pre-select the product chosen on the products page
async function loadProductOptions() {
  const token = localStorage.getItem("token");
  const select = document.getElementById("productId");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      select.innerHTML =
        `<option value="">Select a product</option>` +
        data.products.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("");
      const selectedId = localStorage.getItem("selectedProductId");
      if (selectedId) select.value = selectedId;
    } else {
      showMessage(data.message, "error");
    }
  } catch (err) {
    showMessage("Failed to load products. Please try again.", "error");
  }
}

// Send the review to the server; the create_review procedure does all the checks
async function createReview(e) {
  e.preventDefault();
  const token = localStorage.getItem("token");
  const productId = document.getElementById("productId").value;
  const rating = document.getElementById("rating").value;
  const reviewText = document.getElementById("reviewText").value;

  // Nothing picked is sent as null, so the procedure gives its own error message
  let productIdValue = null;
  if (productId !== "") {
    productIdValue = Number(productId);
  }
  let ratingValue = null;
  if (rating !== "") {
    ratingValue = Number(rating);
  }

  try {
    const res = await fetch("/api/review/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        productId: productIdValue,
        rating: ratingValue,
        reviewText,
      }),
    });
    const data = await res.json();
    if (data.success) {
      showMessage(data.message, "success");
      localStorage.removeItem("selectedProductId");
      localStorage.removeItem("selectedProductName");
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

// Stops text like <script> in a product name from running as code on the page
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}