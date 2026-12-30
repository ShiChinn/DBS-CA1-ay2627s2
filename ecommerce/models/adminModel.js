const { query } = require("../config/database");

// Calls the get_sale_order_summary function with the dashboard's filters
// order_date is sent as text because config/database.js turns date values into empty objects
const getSaleOrderSummary = async (f) => {
  const result = await query(
    `SELECT order_id, order_date::text AS order_date, customer_name, gender, age,
            product_name, category, total_quantity, unit_price, total_amount, status,
            customer_order_count, customer_total_spending
     FROM get_sale_order_summary($1, $2, $3, $4, $5, $6, $7, $8)`,
    [f.startDate, f.endDate, f.productType, f.gender, f.status, f.minAge, f.maxAge, f.sortBy]
  );
  return result.rows;
};

module.exports = { getSaleOrderSummary };