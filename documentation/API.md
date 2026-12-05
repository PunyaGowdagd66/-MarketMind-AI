# MarketMind AI — REST API Documentation

All authenticated endpoints require an `Authorization: Bearer <Firebase_ID_Token>` header verified server-side via `firebase-admin/auth` (`verifyIdToken`). User IDs are derived exclusively from the verified token (`req.user.uid`).

## System Endpoints
- `GET /api/health` — Returns `{ status: "ok", service, timestamp }`.
- `GET /api/status` — Returns safe configuration booleans for IBM watsonx.ai (`configured`, `modelId`, `missingVars`), `newsApiConfigured`, and `firebaseConfigured`. Never exposes secrets.

## Demo Endpoints (Read-Only Sample Data)
- `GET /api/demo/bundle` — Returns the illustrative Electric Scooter Market Research — India bundle (`dataMode: "demo_sample"`).
- `GET /api/demo/export?format=pdf|csv` — Downloads the demo PDF report or structured CSV export.

## Research Projects (Authenticated)
- `POST /api/research` — Validates brief fields and creates a draft project owned by `req.user.uid`.
- `GET /api/research` — Lists projects owned by `req.user.uid`.
- `GET /api/research/:id` — Returns full `ResearchBundle` if owned by `req.user.uid`.
- `DELETE /api/research/:id` — Deletes a user-owned project.
- `POST /api/research/:id/run` — Runs the 5-agent orchestrator (`Market Research -> Competitor Analysis -> Customer Sentiment -> Trend Analysis -> Report Generator`). Rejects concurrent duplicate jobs with HTTP `409`.
- `POST /api/research/:id/retry` — Retries only failed agent stages while preserving completed stage outputs.

## Agents & Analysis Views (Authenticated)
- `GET /api/research/:id/agents` — Lists all 5 `AgentResult` records for the project.
- `GET /api/research/:id/agents/:agentType` — Fetches a single agent result (`market_research`, `competitor_analysis`, `customer_sentiment`, `trend_analysis`, `report_generator`).
- `GET /api/research/:id/overview` — Returns Agent 1 Market Overview & Sources.
- `GET /api/research/:id/competitors` — Returns tracked `CompetitorRecord[]` & Agent 2 comparison.
- `GET /api/research/:id/sentiment` — Returns `CustomerFeedback[]` & Agent 3 sentiment distribution.
- `GET /api/research/:id/trends` — Returns `MarketTrend[]` & Agent 4 forecast assumptions.
- `GET /api/research/:id/insights` — Returns Agent 5 executive synthesis and insights.

## Sources & Multimodal Upload (Authenticated)
- `GET /api/research/:id/sources` — Lists sources linked to the project.
- `POST /api/research/:id/sources` — Adds a public URL (`mode: "url"`), RSS feed (`mode: "rss"`), or manual review (`mode: "manual"`). Enforces SSRF protection.
- `POST /api/sources/upload` — Multipart `file` upload (`.pdf`, `.csv`, `.txt`, `.png`, `.jpg`, `.jpeg`, `.webp`, max 10 MB). Extracts PDF text and CSV reviews/time-series server-side.

## Reports & Alerts (Authenticated)
- `POST /api/research/:id/reports` — Saves a report snapshot from Agent 5.
- `GET /api/research/:id/reports` — Lists saved reports for the project.
- `GET /api/reports/:reportId/download?format=pdf|csv` — Downloads server-cached report.
- `POST /api/reports/export` — Generates PDF or CSV directly from a user-owned Firestore-loaded `ResearchBundle`.
- `GET /api/alerts` — Lists evidence-backed alerts for the authenticated user.
- `PATCH /api/alerts/:alertId/read` — Marks an alert as read.
