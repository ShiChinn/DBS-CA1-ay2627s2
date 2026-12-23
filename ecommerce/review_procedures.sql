CREATE OR REPLACE PROCEDURE create_review(
    IN p_member_id   INT,
    IN p_product_id  INT,
    IN p_rating      INT,
    IN p_review_text TEXT
)
AS $$
DECLARE
    v_count INT;
BEGIN
    -- 1. Member must exist
    SELECT COUNT(*) INTO v_count FROM member WHERE id = p_member_id;
    IF v_count = 0 THEN
        RAISE EXCEPTION 'Member not found.';
    END IF;

    -- 2. Product must exist
    SELECT COUNT(*) INTO v_count FROM product WHERE id = p_product_id;
    IF v_count = 0 THEN
        RAISE EXCEPTION 'Product not found.';
    END IF;

    -- 3. Rating must be 1 to 5
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    -- 4. Review text must not be empty
    IF p_review_text IS NULL OR LENGTH(TRIM(p_review_text)) = 0 THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    -- 5. Member must have a COMPLETED order containing this product
    SELECT COUNT(*) INTO v_count
    FROM sale_order so
    JOIN sale_order_item soi ON so.id = soi.sale_order_id
    WHERE so.member_id = p_member_id
      AND soi.product_id = p_product_id
      AND so.status = 'COMPLETED';
    IF v_count = 0 THEN
        RAISE EXCEPTION 'You can only review products from your completed orders.';
    END IF;

    -- 6. Member must not have reviewed this product already
    SELECT COUNT(*) INTO v_count
    FROM review
    WHERE member_id = p_member_id AND product_id = p_product_id;
    IF v_count > 0 THEN
        RAISE EXCEPTION 'You have already reviewed this product.';
    END IF;

    -- All checks passed: create the review
    INSERT INTO review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating, TRIM(p_review_text));

    RAISE NOTICE 'Review created successfully.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE PROCEDURE update_review(
    IN p_review_id   INT,
    IN p_member_id   INT,
    IN p_rating      INT,
    IN p_review_text TEXT
)
AS $$
DECLARE
    v_owner_id INT;
BEGIN
    -- 1. Review must exist (and find out who wrote it)
    SELECT member_id INTO v_owner_id FROM review WHERE id = p_review_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    -- 2. Only the author can update their own review
    IF v_owner_id <> p_member_id THEN
        RAISE EXCEPTION 'You can only update your own reviews.';
    END IF;

    -- 3. Rating must be 1 to 5
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    -- 4. Review text must not be empty
    IF p_review_text IS NULL OR LENGTH(TRIM(p_review_text)) = 0 THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    -- All checks passed: update the review and its last updated time
    UPDATE review
    SET rating = p_rating,
        review_text = TRIM(p_review_text),
        last_updated = CURRENT_TIMESTAMP
    WHERE id = p_review_id;

    RAISE NOTICE 'Review updated successfully.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE PROCEDURE delete_review(
    IN p_review_id INT,
    IN p_member_id INT
)
AS $$
DECLARE
    v_owner_id INT;
BEGIN
    -- 1. Review must exist (and find out who wrote it)
    SELECT member_id INTO v_owner_id FROM review WHERE id = p_review_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    -- 2. Only the author can delete their own review
    IF v_owner_id <> p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own reviews.';
    END IF;

    -- All checks passed: delete the review
    -- Its comments are deleted automatically by ON DELETE CASCADE
    DELETE FROM review WHERE id = p_review_id;

    RAISE NOTICE 'Review deleted successfully.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_reviews(p_member_id INT)
RETURNS TABLE (
    review_id     INT,
    product_id    INT,
    product_name  VARCHAR,
    rating        INT,
    review_text   TEXT,
    last_updated  TIMESTAMP
)
AS $$
DECLARE
    v_count INT;
BEGIN
    -- 1. Member must exist
    SELECT COUNT(*) INTO v_count FROM member WHERE id = p_member_id;
    IF v_count = 0 THEN
        RAISE EXCEPTION 'Member not found.';
    END IF;

    -- 2. Return all of this member's reviews, newest first
    RETURN QUERY
    SELECT r.id, r.product_id, p.name, r.rating, r.review_text, r.last_updated
    FROM review r
    JOIN product p ON r.product_id = p.id
    WHERE r.member_id = p_member_id
    ORDER BY r.last_updated DESC;
END;
$$ LANGUAGE plpgsql;