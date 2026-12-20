\# WorkSphere Architecture



\## Overview

WorkSphere is a multi-tenant project and task management platform.



\## Components

\- Frontend: Next.js, React, TypeScript and Tailwind CSS.

\- Backend: Node.js, Express and TypeScript REST APIs.

\- Database: PostgreSQL.

\- Queue: Redis and BullMQ.

\- Analytics: Python and FastAPI.



\## Request Flow

1\. Users interact with the Next.js frontend.

2\. The frontend sends authenticated requests to the Express API.

3\. The backend validates authentication and organization permissions.

4\. PostgreSQL stores application data.

5\. Redis and BullMQ handle background jobs.

6\. The analytics service provides analytical functionality.



\## Security

\- JWT-based authentication.

\- Role-based access control.

\- Organization-level authorization.

\- Environment-based configuration.



\## AI

The current AI assistant uses a mock provider behind a provider interface. A production AI provider and grounded retrieval are future implementation work.

