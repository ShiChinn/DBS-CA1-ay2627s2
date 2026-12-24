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
    order_id        INT,
    order_date      TIMESTAMP,
    customer_name   VARCHAR,
    gender          CHAR,
    age             NUMERIC,
    product_name    VARCHAR,
    category        VARCHAR,
    total_quantity  NUMERIC,
    unit_price      NUMERIC,
    total_amount    NUMERIC,
    status          VARCHAR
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
    --    Allowed values match the dashboard's Sort By dropdown
    IF p_sort_by IS NOT NULL AND p_sort_by <> ''
       AND p_sort_by NOT IN ('order_date', 'total_amount', 'total_quantity',
                             'customer_name', 'status') THEN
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
           so.status
    FROM sale_order so
    JOIN member m           ON so.member_id = m.id
    JOIN sale_order_item soi ON so.id = soi.sale_order_id
    JOIN product p          ON soi.product_id = p.id
    WHERE (p_start_date IS NULL OR so.order_datetime >= p_start_date)
      AND (p_end_date IS NULL OR so.order_datetime < p_end_date + 1)
      AND (p_product_type IS NULL OR p_product_type = '' OR p.product_type = p_product_type)
      AND (p_gender IS NULL OR p_gender = '' OR m.gender = p_gender)
      AND (p_status IS NULL OR p_status = '' OR so.status = p_status)
      AND (p_min_age IS NULL OR EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM m.dob) >= p_min_age)
      AND (p_max_age IS NULL OR EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM m.dob) <= p_max_age)
    GROUP BY so.id, so.order_datetime, m.username, m.gender, m.dob,
             p.id, p.name, p.product_type, p.unit_price, so.status
    ORDER BY
        CASE WHEN p_sort_by = 'total_amount'   THEN SUM(soi.quantity * p.unit_price) END DESC,
        CASE WHEN p_sort_by = 'total_quantity' THEN SUM(soi.quantity) END DESC,
        CASE WHEN p_sort_by = 'customer_name'  THEN m.username END ASC,   -- sort by customer name, A to Z
        CASE WHEN p_sort_by = 'status'         THEN so.status END ASC,    -- sort by order status, A to Z
        so.order_datetime DESC;
END;
$$ LANGUAGE plpgsql;