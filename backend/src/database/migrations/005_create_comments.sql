
CREATE TABLE IF NOT EXISTS task_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL,
    task_id UUID NOT NULL,

    author_label VARCHAR(100) NOT NULL DEFAULT 'system',
    content TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT comment_content_not_empty
        CHECK (LENGTH(TRIM(content)) > 0),

    CONSTRAINT comment_task_org_fk
        FOREIGN KEY (task_id, organization_id)
        REFERENCES tasks(id, organization_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task_comments_task
ON task_comments(task_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task_comments_org
ON task_comments(organization_id, created_at DESC);
