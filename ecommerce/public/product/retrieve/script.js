let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  loadProducts();
});

// =============================================================
// TODO: Implement this function to create a comment
// This function should:
// 1. Read the review ID and comment text from the form
// 2. Send a POST request to /api/comment/create
// 3. Display a success or error message
// =============================================================
function createComment(reviewId) {
  // TODO: Students to implement this function
  submitComment(reviewId, null);  // null = top-level comment (not a reply)
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================
function deleteComment(commentId) {
  // TODO: Students to implement this function
  removeComment(commentId);
}

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <button class="btn-review" onclick="goToReview(${p.id}, '${encodeURIComponent(p.name)}')">
            ✍️ Write a Review
          </button>
        </div>
      </div>`;
  }).join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", decodeURIComponent(productName));
  window.location.href = "/review/create";
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}

// =============================================================
// Added: single product view with its reviews and nested comments
// =============================================================

// Remembers which review each comment belongs to, so the right list can be reloaded
const commentReviewMap = {};

document.addEventListener("DOMContentLoaded", () => {
  // Load the extra styles for this section
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/product/retrieve/reviews.css";
  document.head.appendChild(link);

  // Add an empty, hidden section for the single product view
  const detail = document.createElement("div");
  detail.id = "productDetail";
  detail.style.display = "none";
  document.querySelector(".main-content").appendChild(detail);

  // Clicking a product card (but not its Write a Review button) opens that product
  document.getElementById("productGrid").addEventListener("click", (e) => {
    if (e.target.closest(".btn-review")) return;
    const card = e.target.closest(".product-card");
    if (!card || card.classList.contains("skeleton")) return;
    const name = card.querySelector(".product-name").textContent;
    const product = allProducts.find((p) => p.name === name);
    if (product) showProductDetail(product.id);
  });
});

// Show one product's details, then its reviews
async function showProductDetail(productId) {
  const token = localStorage.getItem("token");
  const detail = document.getElementById("productDetail");

  // Hide the product list and show the single product view
  document.querySelector(".filter-bar").style.display = "none";
  document.querySelector(".stats-bar").style.display = "none";
  document.getElementById("productGrid").style.display = "none";
  detail.style.display = "block";
  detail.innerHTML = "<p>Loading...</p>";
  window.scrollTo(0, 0);

  try {
    const res = await fetch(`/api/product/retrieve/${productId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!data.success) {
      detail.innerHTML = `<p>${escapeHtml(data.message)}</p>`;
      return;
    }
    const p = data.product;
    detail.innerHTML = `
      <button class="btn-back" onclick="backToProducts()">← Back to all products</button>
      <div class="detail-card">
        <h2>Retrieve Single Product</h2>
        <table class="detail-table">
          <tr><th>Name</th><th>Description</th><th>Unit Price</th><th>Country</th><th>Product Type</th></tr>
          <tr>
            <td>${escapeHtml(p.name)}</td>
            <td>${escapeHtml(p.description || "")}</td>
            <td>S$${parseFloat(p.unitPrice).toFixed(2)}</td>
            <td>${escapeHtml(p.country || "")}</td>
            <td>${escapeHtml(p.productType || "")}</td>
          </tr>
        </table>
      </div>
      <div class="detail-card">
        <div class="reviews-title">Reviews For This Product</div>
        <div id="reviewsSection"><p>Loading reviews...</p></div>
      </div>`;
    loadProductReviews(productId);
  } catch (err) {
    detail.innerHTML = "<p>Failed to load product. Please try again.</p>";
  }
}

// Go back to the full product list
function backToProducts() {
  document.getElementById("productDetail").style.display = "none";
  document.querySelector(".filter-bar").style.display = "";
  document.querySelector(".stats-bar").style.display = "";
  document.getElementById("productGrid").style.display = "";
}

// Get all reviews for the product, then each review's comments
async function loadProductReviews(productId) {
  const token = localStorage.getItem("token");
  const section = document.getElementById("reviewsSection");
  try {
    const res = await fetch(`/api/review/retrieve/product/${productId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!data.success) {
      section.innerHTML = `<p>${escapeHtml(data.message)}</p>`;
      return;
    }
    if (data.reviews.length === 0) {
      section.innerHTML = "<p>No reviews yet for this product.</p>";
      return;
    }
    // window.createComment is used because inside onclick, plain "createComment"
    // would call the browser's built-in document.createComment instead of ours
    section.innerHTML = data.reviews.map((r) => `
      <div class="review-block">
        <div class="review-meta"><strong>Member Username:</strong> ${escapeHtml(r.username)}</div>
        <div class="review-meta">Rating: <span class="review-stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span></div>
        <div class="review-meta">Review Text: ${escapeHtml(r.reviewText)}</div>
        <div class="review-date">Last Updated: ${formatDateTime(r.updatedAt)}</div>

        <div id="comments-${r.reviewId}"><p>Loading comments...</p></div>

        <div class="comment-form">
          <input class="comment-input" id="comment-input-${r.reviewId}" placeholder="Write a comment..."/>
          <button class="comment-btn" onclick="window.createComment(${r.reviewId})">Comment</button>
        </div>
        <div id="comment-msg-${r.reviewId}"></div>
      </div>`).join("");
    data.reviews.forEach((r) => loadComments(r.reviewId));
  } catch (err) {
    section.innerHTML = "<p>Failed to load reviews. Please try again.</p>";
  }
}

// Get the comments for one review (get_comments function) and show them nested
async function loadComments(reviewId) {
  const token = localStorage.getItem("token");
  const box = document.getElementById(`comments-${reviewId}`);
  try {
    const res = await fetch(`/api/comment/retrieve/${reviewId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!data.success) {
      box.innerHTML = `<p>${escapeHtml(data.message)}</p>`;
      return;
    }
    data.comments.forEach((c) => (commentReviewMap[c.commentId] = reviewId));
    if (data.comments.length === 0) {
      box.innerHTML = `<p class="comment-head">No comments yet.</p>`;
    } else {
      box.innerHTML = renderCommentTree(data.comments, null, reviewId);
    }
  } catch (err) {
    box.innerHTML = "<p>Failed to load comments.</p>";
  }
}

// Builds the nested comments: starts with top-level comments (parent = null),
// then puts each comment's replies underneath it, and their replies under them, and so on
function renderCommentTree(comments, parentId, reviewId) {
  const children = comments.filter((c) => c.parentCommentId === parentId);
  if (children.length === 0) return "";
  const myId = Number(localStorage.getItem("memberId"));

  return `<div class="comment-list">` + children.map((c) => {
    // Only show Delete on the logged-in member's own comments
    let deleteButton = "";
    if (c.memberId === myId) {
      deleteButton = `<button class="link-btn danger" onclick="window.deleteComment(${c.commentId})">Delete</button>`;
    }
    return `
    <div class="comment">
      <div class="comment-head"><strong>${escapeHtml(c.username)}</strong> · ${formatDateTime(c.createdAt)}</div>
      <div class="comment-body">${escapeHtml(c.commentText)}</div>
      <div class="comment-actions">
        <button class="link-btn" onclick="window.toggleReplyForm(${c.commentId})">Reply</button>
        ${deleteButton}
      </div>
      <div class="comment-form" id="reply-form-${c.commentId}" style="display:none">
        <input class="comment-input" id="reply-input-${c.commentId}" placeholder="Write a reply..."/>
        <button class="comment-btn" onclick="window.submitComment(${reviewId}, ${c.commentId})">Reply</button>
      </div>
      ${renderCommentTree(comments, c.commentId, reviewId)}
    </div>`;
  }).join("") + `</div>`;
}

// Show or hide the reply box under a comment
function toggleReplyForm(commentId) {
  const form = document.getElementById(`reply-form-${commentId}`);
  if (form.style.display === "none") {
    form.style.display = "flex";
  } else {
    form.style.display = "none";
  }
}

// Send a new comment or reply; the create_comment procedure does all the checks
async function submitComment(reviewId, parentCommentId) {
  const token = localStorage.getItem("token");
  // A reply reads from its own reply box; a top-level comment reads from the review's comment box
  let inputId = `comment-input-${reviewId}`;
  if (parentCommentId) {
    inputId = `reply-input-${parentCommentId}`;
  }
  const commentText = document.getElementById(inputId).value;

  try {
    const res = await fetch("/api/comment/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reviewId, parentCommentId, commentText }),
    });
    const data = await res.json();
    if (data.success) {
      showCommentMessage(reviewId, data.message, "success");
      document.getElementById(`comment-input-${reviewId}`).value = "";
      loadComments(reviewId);
    } else {
      showCommentMessage(reviewId, data.message, "error");  // e.g. the procedure's error message
    }
  } catch (err) {
    showCommentMessage(reviewId, "Cannot connect to server. Please try again.", "error");
  }
}

// Delete a comment; delete_comment checks it is yours, and its replies go by ON DELETE CASCADE
async function removeComment(commentId) {
  const token = localStorage.getItem("token");
  const reviewId = commentReviewMap[commentId];
  if (!window.confirm("Delete this comment and all its replies?")) return;

  try {
    const res = await fetch("/api/comment/delete", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ commentId }),
    });
    const data = await res.json();
    if (data.success) {
      showCommentMessage(reviewId, data.message, "success");
      loadComments(reviewId);
    } else {
      showCommentMessage(reviewId, data.message, "error");
    }
  } catch (err) {
    showCommentMessage(reviewId, "Cannot connect to server. Please try again.", "error");
  }
}

function showCommentMessage(reviewId, msg, type) {
  const el = document.getElementById(`comment-msg-${reviewId}`);
  el.textContent = msg;
  el.className = `comment-msg ${type}`;
}

// Turns "2026-12-24 23:27:23.33" into a readable date and time
function formatDateTime(text) {
  return new Date(text.replace(" ", "T")).toLocaleString("en-SG");
}

// Stops text like <script> in a review or comment from running as code on the page
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}