# WorkSphere – Multi-Tenant Project Management Platform

## 1. Project Overview

WorkSphere is a multi-tenant project management and workflow automation platform. It provides organization-based project and task management, role-based access control, team collaboration, and productivity analytics.

## 2. Technology Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Queue: Redis and BullMQ
- Analytics: Python
- Analytics API: FastAPI
- Containerization: Docker and Docker Compose

## 3. Main Features

- User authentication with access and refresh tokens
- Organization-based access control
- Project and task management
- Task status and priority management
- Task activity tracking and audit logging
- Team and invitation management
- Task versioning and concurrency protection
- Productivity analytics
- Background job queue infrastructure
- Real-time updates using Server-Sent Events
- Email notification infrastructure
- API documentation through Swagger/OpenAPI

## 4. Project Structure

```text
WorkSphere/
├── backend/
│   └── src/
├── frontend/
│   ├── app/
│   └── lib/
├── analytics/
│   ├── worksphere_analytics/
│   └── tests/
├── analytics_service/
├── docker-compose.yml
└── README.md
```

## 5. Local Development Setup

### Requirements

- Node.js and npm
- Python 3
- PostgreSQL
- Redis
- Docker Desktop (recommended for database and Redis services)

### 5.1 Start Infrastructure

From the project root:

```powershell
docker compose up -d postgres redis
```

### 5.2 Start the Backend

```powershell
cd backend
npm install
npm run dev
```

Backend API:

http://localhost:5000

Health check:

http://localhost:5000/api/v1/health

### 5.3 Start the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

http://localhost:3000

### 5.4 Start the Analytics Service

Open another terminal:

```powershell
cd analytics_service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Analytics API documentation:

http://localhost:8000/docs

### 5.5 Run Analytics Tests

```powershell
cd analytics
python -m pytest -v
```

## 6. Environment Configuration

Configure environment variables locally for database access, JWT signing, and service connections.

Never commit `.env` files, passwords, API keys, database credentials, or production secrets.

Use placeholder values in example environment files.

## 7. API Documentation

The backend API documentation is available through its Swagger/OpenAPI endpoint, where configured.

The analytics service provides interactive API documentation at:

http://localhost:8000/docs

## 8. Background Jobs, Real-Time Updates and Email

- BullMQ and Redis handle notification jobs.
- Failed notification jobs use retries with exponential backoff.
- Exhausted jobs are transferred to a dead-letter queue.
- Workers support graceful shutdown.
- Server-Sent Events provide authenticated organization update streams.
- SMTP email delivery is configured through environment variables.
- Email credentials must be configured locally and must never be committed.

### SMTP Environment Configuration

Configure these variables in the backend environment:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
```

## 9. Real-Time Endpoint

```text
GET /api/v1/realtime/stream?organizationId=<organization-id>
```

The endpoint requires a valid bearer access token and organization membership.

## 10. Testing

### Backend Build

```powershell
cd backend
npm run build
```

### Frontend Build

```powershell
cd frontend
npm run build
```

### Analytics Tests

```powershell
cd analytics
python -m pytest -v
```

## 11. Security

The project includes:

- Authentication and authorization
- Organization membership checks
- Role-based access controls
- Refresh-token rotation
- Audit logging
- Task version checks
- Environment-based secret configuration

Further production security review, deployment configuration, and integration testing should be completed before production use.

## 12. Application Screenshots

### Login Page

![WorkSphere Login](screenshots/login.png)

### Organization Owner Dashboard

![WorkSphere Dashboard](screenshots/dashboard.png)

### Projects Management

![WorkSphere Projects](screenshots/projects.png)

### Tasks Management

![WorkSphere Tasks](screenshots/tasks.png)

### Team Management

![WorkSphere Team](screenshots/team.png)

### Settings

![WorkSphere Settings](screenshots/settings.png)

## 13. Live Deployment

Frontend:

https://worksphere-pied.vercel.app

Backend health check:

https://worksphere-backend-6kq4.onrender.com/api/v1/health

## 14. Project Status

WorkSphere is developed as a capstone assessment project. Its features, testing results, and deployment readiness should be verified against the assessment requirements before production release.

