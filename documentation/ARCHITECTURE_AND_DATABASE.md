# Architecture, Database Schema, Agent Workflow & IBM Cloud Guide

## 1. Five-Agent Orchestration Workflow
```
User Request + Multimodal Uploads
        │
        ▼
[Input Validation & SSRF-Safe Source Collection] (RSS + News API + PDF/CSV/URL)
        │
        ▼
Agent 1: Market Research Agent ──► Market overview, opportunities, challenges, drivers
        │
        ▼
Agent 2: Competitor Analysis Agent ──► Profiles, features, published pricing (never fabricated)
        │
        ▼
Agent 3: Customer Sentiment Agent ──► Positive/Negative/Neutral split, themes, pain points
        │
        ▼
Agent 4: Trend Analysis Agent ──► Historical chart (only if >= 4 points) + assumptions
        │
        ▼
Agent 5: Report Generator Agent ──► Deduplicated 13-section report + conflicts + limitations
        │
        ▼
[Evidence Alert Generator + Cloud Firestore Persistence]
```

## 2. Cloud Firestore Collections (`firebase-blueprint.json`)
All collections isolate access strictly to `request.auth.uid == resource.data.userId` via `firestore.rules`:
- `users/{userId}`: Profile metadata (`userId`, `name`, `email`, `photoURL`, `createdAt`, `updatedAt`).
- `researchProjects/{projectId}`: Project brief, status, and `dataMode`.
- `researchSources/{sourceId}`: Source URL, type, publication date, retrieval date, summary, verification status.
- `agentResults/{resultId}`: Per-agent status, input summary, structured JSON output, and error message.
- `competitors/{competitorId}`: Competitor features, published pricing, positioning, source references.
- `customerFeedback/{feedbackId}`: Review text, sentiment label, themes, source reference.
- `marketTrends/{trendId}`: Trend direction, observations, forecast, assumptions, confidence explanation.
- `researchReports/{reportId}`: Structured 13-section executive report object.
- `alerts/{alertId}`: Severity (`high`/`medium`/`low`), read status, evidence explanation.

## 3. Deploying to IBM Cloud Code Engine
1. Build the production bundle:
   ```bash
   npm run build
   ```
2. Create a `Dockerfile`:
   ```dockerfile
   FROM node:22-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --omit=dev
   COPY . .
   RUN npm run build
   ENV NODE_ENV=production
   EXPOSE 3000
   CMD ["npm", "start"]
   ```
3. Push the container image to IBM Cloud Container Registry (`icr.io`) and deploy to **IBM Cloud Code Engine** with environment secrets `WATSONX_API_KEY`, `WATSONX_PROJECT_ID`, `WATSONX_URL`, `WATSONX_MODEL_ID`, `WATSONX_API_VERSION`, and `APP_URL`.

## 4. Troubleshooting Guide
- **"IBM watsonx.ai is not configured"**: Ensure `WATSONX_API_KEY`, `WATSONX_PROJECT_ID`, `WATSONX_URL`, and `WATSONX_MODEL_ID` are set in Secrets or `.env`. Restart the server after changing env vars.
- **Email/Password login error (`operation-not-allowed`)**: Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method, or use **Continue with Google**.
- **Forecast chart shows "Insufficient historical data"**: Agent 4 intentionally refuses to invent numbers unless at least 4 time-series periods are uploaded via CSV or found in sources.

## 5. Hackathon Demo Walkthrough (3-Minute Script)
1. **Problem & Entry**: Open MarketMind AI -> Click **Explore Demo Workspace** to showcase the **Electric Scooter Market Research — India** project (`DEMO DATA` banner clearly visible).
2. **Market Pulse**: Walk through **Overview** KPIs, **Competitor Analysis** table, **Customer Sentiment** donut chart, and **Market Trends** chart with explicit assumptions.
3. **Live 5-Agent Run**: Sign in with Google -> Open **New Research** -> Click **Load Sample E-Scooter Prompt** -> Upload a CSV of reviews -> Click **Start AI Market Research** and watch all 5 agents execute.
4. **Export**: Open **Research Reports** -> Click **Download PDF Report** and **Export CSV Data** to show audit-ready deliverables.
