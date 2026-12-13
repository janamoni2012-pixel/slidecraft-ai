# SlideCraft AI — Google Cloud Run Production Deployment Guide

This document covers environment configuration, secret management, container builds, and verification steps for deploying SlideCraft AI to Google Cloud Run.

## 1. Required Environment Variables & Secrets

| Variable | Required | Where to Set | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Recommended (optional if using Demo Mode only) | Google Cloud Secret Manager | Server-side Gemini API key (`@google/genai`). Never expose to client code or bake into Docker images. |
| `NODE_ENV` | Yes (`production`) | Set in `Dockerfile` | Enables static SPA serving from `dist/`, structured JSON logs, and sanitized error responses. |
| `PORT` | Yes (`8080` default) | Injected automatically by Cloud Run | HTTP listening port for the Express server. |
| `APP_URL` | Optional | Cloud Run env var | Public service URL for canonical SEO tags and `sitemap.xml`. |
| `RENDER_EXTERNAL_URL` | Auto-injected on Render | Render runtime | Automatically used for canonical URL, Open Graph URLs, and `sitemap.xml`. |

## 2. Store `GEMINI_API_KEY` in Google Cloud Secret Manager

```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="us-central1"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com

# Create secret from stdin (replace with your real key)
printf '%s' "YOUR_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-

# Grant Cloud Run runtime service account access to read the secret
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

## 3. Deploy to Google Cloud Run

Deploy directly from source using the included `Dockerfile`:

```bash
gcloud run deploy slidecraft-ai \
  --source . \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --timeout 120 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars="NODE_ENV=production" \
  --set-secrets="GEMINI_API_KEY=gemini-api-key:latest"
```

### Key Cloud Run Settings Explained
- **Timeout (`--timeout=120`)**: Allows sufficient headroom for multi-slide Gemini structured generation and parallel Wikimedia Commons image resolution.
- **Trust Proxy (`app.set('trust proxy', 1)`)**: Configured in `server.ts` so per-IP rate limiting reads the true client IP from Cloud Run's `X-Forwarded-For` header.
- **Graceful Shutdown**: `server.ts` handles `SIGTERM` and drains in-flight requests cleanly before Cloud Run stops the container.
- **Demo Mode Fallback**: If `GEMINI_API_KEY` is omitted or unavailable, `/api/capabilities` reports `geminiConfigured: false` and users can toggle **Demo Mode** to generate, edit, source images, and export `.pptx` files without errors.

## 4. API Rate Limits & Security Controls

- `GET /api/health`: Un-throttled Cloud Run health & readiness endpoint.
- `POST /api/presentations/generate` & `POST /api/slides/regenerate`: Rate-limited to **12 requests / minute per IP** with strict input validation (`slideCount` 3–16, bounded text lengths, validated enums).
- `GET /api/images/search` & `GET /api/images/proxy`: Rate-limited to **45 requests / minute per IP**; the image proxy enforces HTTPS-only allowlisted Wikimedia/Openverse/Flickr hosts, manual redirect validation, allowed image MIME types (`jpeg`, `png`, `webp`, `gif`), and an 8 MB ceiling.

## 5. Post-Deployment Verification

```bash
SERVICE_URL=$(gcloud run services describe slidecraft-ai --region "$REGION" --format='value(status.url)')

# 1. Verify health endpoint
curl -s "$SERVICE_URL/api/health"

# 2. Verify Gemini secret injection & image sources
curl -s "$SERVICE_URL/api/capabilities"

# 3. Verify rate-limit headers on API endpoints
curl -i -s "$SERVICE_URL/api/images/search?q=architecture" | grep -i ratelimit
```
