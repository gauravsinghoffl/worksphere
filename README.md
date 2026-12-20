\# WorkSphere – Multi-Tenant Project Management Platform



\## Project Overview



WorkSphere is a multi-tenant project management and workflow automation platform. It provides organization-based project and task management, role-based access, team collaboration, and productivity analytics.



\## Technology Stack



\- \*\*Frontend:\*\* Next.js, React, TypeScript, Tailwind CSS

\- \*\*Backend:\*\* Node.js, Express, TypeScript

\- \*\*Database:\*\* PostgreSQL

\- \*\*Queue:\*\* Redis and BullMQ

\- \*\*Analytics:\*\* Python

\- \*\*Analytics API:\*\* FastAPI

\- \*\*Containerization:\*\* Docker and Docker Compose



\## Main Features



\- User authentication with access and refresh tokens

\- Organization-based access control

\- Project and task management

\- Task status and priority management

\- Task activity and audit logging

\- Team and invitation management

\- Task versioning and concurrency protection

\- Productivity analytics

\- Background job queue infrastructure

\- API documentation through Swagger



\## Project Structure



```text

WorkSphere/

├── backend/

│   └── src/

├── frontend/

│   ├── app/

│   └── lib/

├── analytics/

│   ├── worksphere\_analytics/

│   └── tests/

├── analytics\_service/

├── docker-compose.yml

└── README.md

```



\## Local Development Setup



\### Requirements



\- Node.js and npm

\- Python 3

\- PostgreSQL

\- Redis

\- Docker Desktop (recommended for database and Redis services)



\### 1. Start infrastructure



From the project root:



```powershell

docker compose up -d postgres redis

```



\### 2. Start the backend



```powershell

cd backend

npm install

npm run dev

```



Backend API:



`http://localhost:5000`



Health check:



`http://localhost:5000/api/v1/health`



\### 3. Start the frontend



Open another terminal:



```powershell

cd frontend

npm install

npm run dev

```



Frontend:



`http://localhost:3000`



\### 4. Start analytics service



Open another terminal:



```powershell

cd analytics\_service

pip install -r requirements.txt

uvicorn main:app --reload --port 8000

```



API documentation:



`http://localhost:8000/docs`



\### 5. Run analytics tests



```powershell

cd analytics

python -m pytest -v

```



\## Environment Configuration



Configure environment variables locally for database access, JWT signing, and service connections.



Never commit `.env` files, passwords, API keys, or production secrets. Use placeholder values in any example environment file.



\## API Documentation



The backend API documentation is available through its Swagger/OpenAPI endpoint, where configured.



The analytics service provides interactive documentation at:



`http://localhost:8000/docs`



\## Testing



Run backend and frontend builds:



```powershell

cd backend

npm run build



cd ../frontend

npm run build

```



Run Python analytics tests:



```powershell

cd analytics

python -m pytest -v

```



\## Security



The project includes authentication, organization membership checks, role-based access controls, refresh-token rotation, audit logging, and task version checks.



Further production security review, deployment configuration, and integration testing should be completed before production use.



\## Project Status



This project is developed as a capstone assessment. Features and deployment readiness should be verified against the assessment requirements before production release.

