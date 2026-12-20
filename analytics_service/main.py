
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from worksphere_analytics.processor import process_activity


app = FastAPI(
    title="WorkSphere Analytics API",
    version="1.0.0",
    description="Project productivity and task analytics service",
)


class Activity(BaseModel):
    user_id: str = "unassigned"
    status: str
    due_date: Optional[str] = None


class AnalyticsRequest(BaseModel):
    organization_id: str = Field(min_length=1)
    activities: list[Activity]


@app.get("/health")
def health():
    return {"status": "healthy", "service": "worksphere-analytics"}


@app.post("/api/v1/analytics/productivity")
def productivity(request: AnalyticsRequest):
    try:
        report = process_activity(
            activity.model_dump()
            for activity in request.activities
        )
        return {
            "organization_id": request.organization_id,
            "report": report,
        }
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Could not process analytics request",
        ) from exc
