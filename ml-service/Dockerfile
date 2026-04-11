# Dockerfile for PulseOps ML Service (Phase 4)

FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY ml_api.py .
COPY train_model.py .

# Create directories
RUN mkdir -p logs model_artifacts data

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')" || exit 1

# Expose ports
EXPOSE 8000 9090

# Environment
ENV PYTHONUNBUFFERED=1
ENV LOG_LEVEL=INFO

# Start service
CMD ["uvicorn", "ml_api:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
