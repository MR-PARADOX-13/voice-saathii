# Stage 1: build the React web app if it exists
FROM node:20-slim AS web
WORKDIR /web
COPY frontend/ ./
RUN if [ -f package.json ]; then \
      (npm ci || npm install) && npm run build; \
    else \
      mkdir -p dist; \
    fi

# Stage 2: backend
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
COPY --from=web /web/dist/ ./app/static/
RUN python -m app.nlp.train
EXPOSE 3000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-3000}"]
