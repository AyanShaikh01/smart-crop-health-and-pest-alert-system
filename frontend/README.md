# SCHPAS Frontend

Responsive React + Vite + TypeScript frontend for the existing Smart Crop Health and Pest Alert System (SCHPAS) FastAPI backend. This repository contains frontend code only; it does not create or modify backend services.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local Vite URL printed in the terminal. Node.js 20+ is recommended.

## Environment

- **`VITE_API_BASE_URL` (required):** the FastAPI origin reachable from the browser, for example `http://127.0.0.1:8000` when the browser and API are on the same computer. Replace this sample with the actual API URL. A hosted Preview cannot reach the agent sandbox's `127.0.0.1`; use an API origin accessible to the browser and configure backend CORS for the Preview origin.
- **`VITE_OPENAPI_PATH` (optional):** path to the FastAPI OpenAPI JSON document. Defaults to `/openapi.json`.

Copy `.env.example` to `.env` before running the app. Do not put secrets in `VITE_*` variables; Vite values are public in the browser bundle.

## Backend contract discovery

The sign-in and registration forms discover their actual operation names, request fields, and content types from the backend OpenAPI document. The image upload field name and multipart route are also read from that document. If OpenAPI is unavailable, the UI reports the connection/configuration issue and does not fabricate a successful login, registration, or image upload. The backend remains the source of truth for users, crop data, classifications, recommendations, alerts, and detection history.

The leaf workflow uploads the selected file once to the documented crop image-upload operation, then predicts using the returned stored image ID. It never resends the raw file to prediction. JWTs returned by the backend are held in session-scoped browser storage; cookie-based auth is sent with credentials when the backend enables it.

## Implemented API paths

- Crop records: `GET/POST /crops`, `GET/PUT/DELETE /crops/{crop_id}`
- Stored image upload: `POST /images/crops/{crop_id}` (multipart field discovered from OpenAPI)
- Prediction: `POST /api/v1/detections/{image_id}/predict`
- Dashboard: `GET /api/v1/dashboard/summary`
- Alerts: `GET /api/v1/alerts`, `PATCH /api/v1/alerts/{alert_id}/read`
- History: `GET /api/v1/history`, `GET /api/v1/history/crops/{crop_id}`

Authentication and any optional current-user lookup use operations discovered in OpenAPI; no route names are hard-coded.
