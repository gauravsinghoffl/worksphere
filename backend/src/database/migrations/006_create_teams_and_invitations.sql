
CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    name VARCHAR(100) NOT NULL,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_team_name_per_org
        UNIQUE (organization_id, name),

    CONSTRAINT unique_team_org_pair
        UNIQUE (id, organization_id)
);

CREATE TABLE IF NOT EXISTS invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    team_id UUID,

    email VARCHAR(255) NOT NULL,

    role VARCHAR(30) NOT NULL DEFAULT 'member'
        CHECK (role IN ('owner', 'manager', 'member', 'auditor')),

    token_hash VARCHAR(255) NOT NULL UNIQUE,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT invitation_team_org_fk
        FOREIGN KEY (team_id, organization_id)
        REFERENCES teams(id, organization_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_teams_organization
ON teams(organization_id);

CREATE INDEX IF NOT EXISTS idx_invitations_organization
ON invitations(organization_id);

CREATE INDEX IF NOT EXISTS idx_invitations_email
ON invitations(email);
