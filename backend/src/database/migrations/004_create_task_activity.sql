
CREATE UNIQUE INDEX IF NOT EXISTS idx_tasks_id_org_unique
ON tasks(id, organization_id);

CREATE TABLE IF NOT EXISTS task_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    task_id UUID NOT NULL,

    action VARCHAR(50) NOT NULL,

    old_value JSONB,
    new_value JSONB,

    actor_label VARCHAR(100) NOT NULL DEFAULT 'system',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT activity_task_org_fk
        FOREIGN KEY (task_id, organization_id)
        REFERENCES tasks(id, organization_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task_activity_task
ON task_activity(task_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task_activity_org
ON task_activity(organization_id, created_at DESC);
