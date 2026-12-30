DROP FUNCTION IF EXISTS get_sale_order_summary(DATE, DATE, VARCHAR, CHAR, VARCHAR, INT, INT, VARCHAR);

CREATE OR REPLACE FUNCTION get_sale_order_summary(
    p_start_date    DATE,
    p_end_date      DATE,
    p_product_type  VARCHAR,
    p_gender        CHAR,
    p_status        VARCHAR,
    p_min_age       INT,
    p_max_age       INT,
    p_sort_by       VARCHAR
)
RETURNS TABLE (
    order_id                 INT,
    order_date               TIMESTAMP,
    customer_name            VARCHAR,
    gender                   CHAR,
    age                      NUMERIC,
    product_name             VARCHAR,
    category                 VARCHAR,
    total_quantity           NUMERIC,
    unit_price               NUMERIC,
    total_amount             NUMERIC,
    status                   VARCHAR,
    customer_order_count     BIGINT,    -- customer's number of completed orders
    customer_total_spending  NUMERIC    -- customer's total spent on completed orders
)
AS $$
BEGIN
    -- 1. Validate the date range
    IF p_start_date IS NOT NULL AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Start date cannot be after end date.';
    END IF;

    -- 2. Validate the age range
    IF p_min_age IS NOT NULL AND p_max_age IS NOT NULL
       AND p_min_age > p_max_age THEN
        RAISE EXCEPTION 'Minimum age cannot be more than maximum age.';
    END IF;

    -- 3. Validate the sort option
    IF p_sort_by IS NOT NULL AND p_sort_by <> ''
       AND p_sort_by NOT IN ('order_date', 'total_amount', 'total_quantity',
                             'customer_name', 'status',
                             'order_count', 'total_spending') THEN
        RAISE EXCEPTION 'Invalid sort option.';
    END IF;

    -- 4. Join, filter, group, aggregate and sort
    RETURN QUERY
    SELECT so.id,
           so.order_datetime,
           m.username,
           m.gender,
           EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM m.dob),
           p.name,
           p.product_type,
           SUM(soi.quantity),
           p.unit_price,
           SUM(soi.quantity * p.unit_price),
           so.status,
           ms.order_count,
           ms.total_spending
    FROM sale_order so
    JOIN member m            ON so.member_id = m.id
    JOIN sale_order_item soi ON so.id = soi.sale_order_id
    JOIN product p           ON soi.product_id = p.id

    -- Subquery: groups all orders by member to work out each member's
    -- number of completed orders and total spending on completed orders
    JOIN (SELECT so2.member_id,
                 COUNT(DISTINCT CASE WHEN so2.status = 'COMPLETED' THEN so2.id END) AS order_count,
                 SUM(CASE WHEN so2.status = 'COMPLETED' THEN soi2.quantity * p2.unit_price ELSE 0 END) AS total_spending
          FROM sale_order so2
          JOIN sale_order_item soi2 ON so2.id = soi2.sale_order_id
          JOIN product p2           ON soi2.product_id = p2.id
          GROUP BY so2.member_id) AS ms
      ON ms.member_id = m.id

    WHERE (p_start_date IS NULL OR so.order_datetime >= p_start_date)
      AND (p_end_date IS NULL OR so.order_datetime < p_end_date + 1)
      AND (p_product_type IS NULL OR p_product_type = '' OR p.product_type = p_product_type)
      AND (p_gender IS NULL OR p_gender = '' OR m.gender = p_gender)
      AND (p_status IS NULL OR p_status = '' OR so.status = p_status)
      AND (p_min_age IS NULL OR EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM m.dob) >= p_min_age)
      AND (p_max_age IS NULL OR EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM m.dob) <= p_max_age)
    GROUP BY so.id, so.order_datetime, m.username, m.gender, m.dob,
             p.id, p.name, p.product_type, p.unit_price, so.status,
             ms.order_count, ms.total_spending
    ORDER BY
        CASE WHEN p_sort_by = 'total_amount'   THEN SUM(soi.quantity * p.unit_price) END DESC,
        CASE WHEN p_sort_by = 'total_quantity' THEN SUM(soi.quantity) END DESC,
        CASE WHEN p_sort_by = 'customer_name'  THEN m.username END ASC,
        CASE WHEN p_sort_by = 'status'         THEN so.status END ASC,
        CASE WHEN p_sort_by = 'order_count'    THEN ms.order_count END DESC,     -- most orders first
        CASE WHEN p_sort_by = 'total_spending' THEN ms.total_spending END DESC,  -- highest spenders first
        so.order_datetime DESC;
END;
$$ LANGUAGE plpgsql;