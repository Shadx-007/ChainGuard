FROM python:3.11-slim
WORKDIR /app
COPY services/api/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY services/api /app/services/api
COPY ml /app/ml
COPY graph-engine /app/graph-engine
COPY data /app/data
ENV PYTHONPATH=/app
EXPOSE 8000
CMD ["uvicorn", "services.api.app.main:app", "--host", "0.0.0.0", "--port", "8000"]