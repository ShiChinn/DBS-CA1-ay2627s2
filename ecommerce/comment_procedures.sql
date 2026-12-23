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

CREATE OR REPLACE FUNCTION get_comments(p_review_id INT)
RETURNS TABLE (
    comment_id         INT,
    review_id          INT,
    parent_comment_id  INT,
    member_id          INT,
    username           VARCHAR,
    comment_text       TEXT,
    created_at         TIMESTAMP
)
AS $$
DECLARE
    v_count INT;
BEGIN
    -- 1. Review must exist
    SELECT COUNT(*) INTO v_count FROM review WHERE id = p_review_id;
    IF v_count = 0 THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    -- 2. Return all comments on this review, oldest first
    --    parent_comment_id NULL = top-level comment, otherwise a reply
    RETURN QUERY
    SELECT c.id, c.review_id, c.parent_comment_id, c.member_id,
           m.username, c.comment_text, c.created_at
    FROM review_comment c
    JOIN member m ON c.member_id = m.id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at ASC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE PROCEDURE delete_comment(
    IN p_comment_id INT,
    IN p_member_id  INT
)
AS $$
DECLARE
    v_owner_id INT;
BEGIN
    -- 1. Comment must exist (and find out who wrote it)
    SELECT member_id INTO v_owner_id FROM review_comment WHERE id = p_comment_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment not found.';
    END IF;

    -- 2. Only the author can delete their own comment
    IF v_owner_id <> p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own comments.';
    END IF;

    -- All checks passed: delete the comment
    -- Its replies are deleted automatically by ON DELETE CASCADE
    DELETE FROM review_comment WHERE id = p_comment_id;

    RAISE NOTICE 'Comment deleted successfully.';
END;
$$ LANGUAGE plpgsql;