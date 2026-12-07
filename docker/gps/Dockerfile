FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY backend/python-api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/python-api/ .
RUN useradd -r -u 1001 app && chown -R app /app
USER app
EXPOSE 8001
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8001", "--proxy-headers", "--forwarded-allow-ips", "*"]
