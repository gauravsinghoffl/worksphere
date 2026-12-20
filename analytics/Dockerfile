
FROM python:3.12-slim
WORKDIR /app
COPY analytics/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY analytics/worksphere_analytics ./worksphere_analytics
COPY analytics_service ./analytics_service
ENV PYTHONPATH=/app
EXPOSE 8000
CMD ["uvicorn", "main:app", "--app-dir", "analytics_service", "--host", "0.0.0.0", "--port", "8000"]
