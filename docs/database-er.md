\# WorkSphere Database Design



\## Database

PostgreSQL is used as the primary relational database.



\## Core Entities

\- Users: Stores user accounts.

\- Organizations: Stores tenant organizations.

\- Organization Members: Connects users to organizations and assigns roles.

\- Projects: Stores organization projects.

\- Tasks: Stores project tasks.

\- Comments: Stores task discussions.

\- Teams: Stores team information.

\- Invitations: Tracks organization invitations.

\- Milestones: Tracks project milestones.

\- Audit Logs: Records important application activities.



\## Relationships

\- An organization has multiple members.

\- A user can belong to multiple organizations.

\- An organization has multiple projects.

\- A project has multiple tasks.

\- A task can have multiple comments.

\- Audit logs record user and resource activity.



\## Tenant Isolation

Organization membership and authorization checks restrict access to tenant data.



\## Integrity

Foreign keys and database constraints maintain relational integrity.

