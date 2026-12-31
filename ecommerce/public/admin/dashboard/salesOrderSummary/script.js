// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Redirect non-admins away
  if (!token || parseInt(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "Admin";
  document.getElementById("navUsername").textContent = username;

  // Set default date range: last 6 months to today
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  document.getElementById("endDate").value = formatDate(today);
  document.getElementById("startDate").value = formatDate(sixMonthsAgo);
});

function formatDate(date) {
  return date.toISOString().split("T")[0];
}

// =============================================================
// TODO: Implement this function to load the sales order summary
// This function should:
// 1. Read the filter values from the form
// 2. Send a GET request to the API endpoint with the filters
// 3. Display the results in the table 
// 4. Update the stat cards with the summary data
// =============================================================
async function loadSummary() {
// TODO: Students to implement this function  
  const token = localStorage.getItem("token");
  const msgEl = document.getElementById("message");

  // 1. Read the filter values from the form
  const params = new URLSearchParams({
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    productType: document.getElementById("productCategory").value,
    sortBy: document.getElementById("sortBy").value,
    gender: document.getElementById("genderFilter").value,
    status: document.getElementById("statusFilter").value,
  });

  try {
    // 2. Send the filters to the server, which calls get_sale_order_summary
    const res = await fetch(`/api/admin/dashboard/salesOrderSummary?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();

    if (data.success) {
      msgEl.className = "message hidden";
      renderTable(data.data);      // 3. Show the results in the table
      updateStatCards(data.data);  // 4. Update the stat cards
    } else {
      showMessage(msgEl, data.message, "error");  // e.g. the function's error message
      clearTable();
    }
  } catch (err) {
    showMessage(msgEl, "Server error. Please try again.", "error");
    clearTable();
  }
}

// =============================================================
// TODO: Implement this function to render the table
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Loop through the rows and generate HTML table rows
// 3. Dispaly the rows in the table body
// =============================================================
function renderTable(rows) {
// TODO: Students to implement this function
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");
  let plural = "";
  if (rows.length !== 1) {
    plural = "s";
  }
  countEl.textContent = `${rows.length} record${plural} found`;

  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="table-placeholder">
          <div class="placeholder-content">
            <div class="placeholder-icon">🔍</div>
            <p>No records match your filter criteria.</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  const statusClass = { COMPLETED: "status-completed", PACKING: "status-packing", CANCELLED: "status-cancelled" };

  tbody.innerHTML = rows.map((r) => {
    // Show M / F as words
    let genderText = "–";
    if (r.gender === "M") {
      genderText = "Male";
    } else if (r.gender === "F") {
      genderText = "Female";
    }
    return `
    <tr>
      <td><strong>#${r.orderId}</strong></td>
      <td>${new Date(r.orderDate.replace(" ", "T")).toLocaleDateString("en-SG", { day: "2-digit", month: "short", year: "numeric" })}</td>
      <td>
        ${escapeHtml(r.customerName)} <br/>
        <small style="color:#888">${r.customerOrderCount} completed orders · S$${parseFloat(r.customerTotalSpending).toFixed(2)} spent</small>
      </td>
      <td>${genderText}</td>
      <td>${escapeHtml(r.productName)}</td>
      <td>${escapeHtml(r.category || "–")}</td>
      <td>${r.totalQuantity}</td>
      <td>S$${parseFloat(r.unitPrice).toFixed(2)}</td>
      <td><strong>S$${parseFloat(r.totalAmount).toFixed(2)}</strong></td>
      <td><span class="status-badge ${statusClass[r.status] || ""}">${escapeHtml(r.status)}</span></td>
    </tr>`;
  }).join("");
}

// =============================================================
// TODO: Implement this function to update the stat cards
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Calculate the total orders, total revenue, total customers
//    and average order value 
// 3. Display the values in the stat cards
// =============================================================
function updateStatCards(rows) {
// TODO: Students to implement this function
  // Revenue only counts COMPLETED orders (cancelled and packing orders are not paid revenue)
  const completed = rows.filter((r) => r.status === "COMPLETED");

  const totalOrders = new Set(rows.map((r) => r.orderId)).size;
  const totalCustomers = new Set(rows.map((r) => r.customerName)).size;
  const totalRevenue = completed.reduce((sum, r) => sum + parseFloat(r.totalAmount), 0);
  const completedOrders = new Set(completed.map((r) => r.orderId)).size;
  let avgOrder = 0;
  if (completedOrders > 0) {
    avgOrder = totalRevenue / completedOrders;
  }

  document.getElementById("statTotalOrders").textContent = totalOrders;
  document.getElementById("statTotalRevenue").textContent = `S$${totalRevenue.toFixed(2)}`;
  document.getElementById("statTotalCustomers").textContent = totalCustomers;
  document.getElementById("statAvgOrder").textContent = `S$${avgOrder.toFixed(2)}`;
}

function clearTable() {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");
  countEl.textContent = "No data loaded";
  tbody.innerHTML = `
    <tr>
      <td colspan="10" class="table-placeholder">
        <div class="placeholder-content">
          <div class="placeholder-icon">📊</div>
          <p>Use the filters above and click <strong>Search</strong> to load data.</p>
        </div>
      </td>
    </tr>`;

  // Reset stat cards
  ["statTotalOrders", "statTotalRevenue", "statTotalCustomers", "statAvgOrder"]
    .forEach((id) => {
      document.getElementById(id).textContent = "–";
    });
}

function resetFilters() {
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  document.getElementById("startDate").value = formatDate(sixMonthsAgo);
  document.getElementById("endDate").value = formatDate(today);
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";

  clearTable();
  document.getElementById("message").className = "message hidden";
}

// =============================================================
// TODO: Implement this function to export the table as CSV
// This function should:
// 1. Read the table rows from the HTML table
// 2. Convert the rows to CSV format
// 3. Trigger a file download
// =============================================================
function exportCSV() {
// Optional: Students to implement this function 
  const msgEl = document.getElementById("message");
  const rows = document.querySelectorAll("#summaryTable tr");

  // 1. Only export if the table has real data (not the placeholder row)
  if (rows.length <= 1 || document.querySelector("#summaryTableBody .table-placeholder")) {
    showMessage(msgEl, "No data to export. Please search first.", "error");
    return;
  }

  // 2. Turn each table row into one CSV line (each value in quotes, commas between)
  const csv = Array.from(rows).map((row) =>
    Array.from(row.querySelectorAll("th, td"))
      .map((cell) => `"${cell.textContent.trim().replace(/\s+/g, " ").replace(/"/g, '""')}"`)
      .join(",")
  ).join("\n");

  // 3. Download it as a file
  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "sales_order_summary.csv";
  link.click();
}

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

// Add the 2 extra sort options (worked out in get_sale_order_summary) to the Sort By dropdown
document.addEventListener("DOMContentLoaded", () => {
  const sortBy = document.getElementById("sortBy");
  sortBy.add(new Option("Most Completed Orders (Customer)", "order_count"));
  sortBy.add(new Option("Highest Total Spending (Customer)", "total_spending"));
});

// Stops text like <script> in a name from running as code on the page
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}