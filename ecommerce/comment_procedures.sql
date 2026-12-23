CREATE OR REPLACE PROCEDURE create_comment(
    IN p_review_id         INT,
    IN p_member_id         INT,
    IN p_parent_comment_id INT,
    IN p_comment_text      TEXT
)
AS $$
DECLARE
    v_author_id        INT;
    v_parent_review_id INT;
    v_count            INT;
BEGIN
    -- 1. Review must exist (and find out who wrote it)
    SELECT member_id INTO v_author_id FROM review WHERE id = p_review_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    -- 2. Member must exist
    SELECT COUNT(*) INTO v_count FROM member WHERE id = p_member_id;
    IF v_count = 0 THEN
        RAISE EXCEPTION 'Member not found.';
    END IF;

    -- 3. Comment text must not be empty
    IF p_comment_text IS NULL OR LENGTH(TRIM(p_comment_text)) = 0 THEN
        RAISE EXCEPTION 'Comment cannot be empty.';
    END IF;

    IF p_parent_comment_id IS NULL THEN
        -- 4. Top-level comment: the review author cannot comment on their own review
        IF p_member_id = v_author_id THEN
            RAISE EXCEPTION 'You cannot comment on your own review. You can only reply to other members'' comments.';
        END IF;
    ELSE
        -- 5. Reply: the parent comment must exist and belong to the same review
        SELECT review_id INTO v_parent_review_id
        FROM review_comment WHERE id = p_parent_comment_id;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'The comment you are replying to does not exist.';
        END IF;
        IF v_parent_review_id <> p_review_id THEN
            RAISE EXCEPTION 'The comment you are replying to belongs to a different review.';
        END IF;
    END IF;

    -- All checks passed: create the comment
    INSERT INTO review_comment (review_id, member_id, parent_comment_id, comment_text)
    VALUES (p_review_id, p_member_id, p_parent_comment_id, TRIM(p_comment_text));

    RAISE NOTICE 'Comment created successfully.';
END;
$$ LANGUAGE plpgsql;