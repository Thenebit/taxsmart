FROM python:3.11-slim

WORKDIR /app

# System deps for all Python packages:
# - gcc, libpq-dev: for psycopg2-binary and asyncpg
# - curl: for health check
# - libpoppler-cpp-dev: for pdfplumber PDF parsing
# - wkhtmltopdf: for reportlab PDF generation (optional, reportlab works without it)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    libpq-dev \
    curl \
    libffi-dev \
    libssl-dev \
    libpoppler-cpp-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip first to avoid old resolver issues
RUN pip install --no-cache-dir --upgrade pip setuptools wheel

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create required directories
RUN mkdir -p /app/uploads /app/logs

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--log-level", "info"]
