\# WorkSphere System Architecture



```mermaid

flowchart TD

&#x20;   U\[Users] --> FE\[Next.js Frontend]

&#x20;   FE --> API\[Express REST API]

&#x20;   API --> AUTH\[JWT Authentication and RBAC]

&#x20;   API --> DB\[(PostgreSQL)]

&#x20;   API --> Q\[BullMQ Notification Queue]

&#x20;   Q --> R\[(Redis)]

&#x20;   R --> W\[Background Worker]

&#x20;   W --> EMAIL\[Email Provider - Future Integration]

&#x20;   API --> AS\[FastAPI Analytics Service]

&#x20;   AS --> PY\[Python Analytics Processing]

&#x20;   PY --> DB

