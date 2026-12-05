# MarketMind AI

**Your Intelligent AI-Powered Market Research Team**

MarketMind AI transforms scattered market news, customer reviews, competitor profiles, and uploaded research documents into a structured market intelligence workspace with interactive visualizations, evidence-backed alerts, and downloadable PDF/CSV executive reports.

---

## 1. Problem Statement & Objectives
Organizations, founders, and students struggle to evaluate new markets because competitor specs, customer sentiment, industry news, and historical trends live across disconnected sources.

MarketMind AI solves this by delivering four core capabilities:
1. **Fuse Disparate Sources**: Collects public RSS news feeds, optional authorized News API results, public URLs, and user-uploaded PDFs/CSVs/reviews.
2. **Multimodal Input**: Supports text briefs, server-side PDF text extraction, CSV review & time-series parsing, chart image attachments with transparent OCR status, and browser speech-to-text dictation.
3. **Predictive & Agentic Layer**: Coordinates five specialized research agents powered by **IBM Granite (via IBM watsonx.ai)** on the server, generating alerts strictly when backed by analyzed evidence.
4. **Visualize the Market Pulse**: Interactive Recharts dashboards for sentiment distribution, competitor comparison, and trend trajectories with explicit assumption and limitation disclosures.

---

## 2. Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Node.js, Express, TypeScript (`tsx`), Multer, `pdf-parse`, `csv-parse`, `pdfkit`, Helmet, `express-rate-limit`
- **Database & Auth**: Firebase Authentication (Google Sign-In + Email/Password) & Cloud Firestore with hardened `firestore.rules`
- **AI Engine**: IBM Granite via official IBM watsonx.ai REST API (`server/services/ibmGraniteService.ts`)
- **Testing**: Node built-in test runner (`node:test`) via `tsx --test`

---

## 3. Folder Structure
```
marketmind-ai/
├── server.ts                          # Express + Vite full-stack entry point (port 3000)
├── server/
│   ├── agents/                        # Five modular AI research agents
│   │   ├── marketResearchAgent.ts
│   │   ├── competitorAnalysisAgent.ts
│   │   ├── customerSentimentAgent.ts
│   │   ├── trendAnalysisAgent.ts
│   │   ├── reportGeneratorAgent.ts
│   │   └── localFallbackAnalyzer.ts
│   ├── orchestration/
│   │   └── researchOrchestrator.ts    # Sequential 5-agent coordinator & retry handler
│   ├── services/
│   │   ├── ibmGraniteService.ts       # IBM Cloud IAM + watsonx.ai inference client
│   │   ├── sourceCollectionService.ts # RSS, News API, public URL fetch & deduplication
│   │   ├── documentParserService.ts   # PDF, CSV, TXT, and image upload parser
│   │   ├── alertsService.ts           # Evidence-backed alert generation
│   │   ├── reportExportService.ts     # 13-section PDF (pdfkit) & CSV exporter
│   │   └── demoDataService.ts         # Clearly-labeled Electric Scooter India demo bundle
│   ├── database/
│   │   └── projectStore.ts            # User-scoped server session cache
│   ├── middleware/
│   │   └── authMiddleware.ts          # Firebase ID token verification (verifyIdToken)
│   ├── routes/
│   │   └── api.ts                     # REST API endpoints
│   └── utils/
│       └── validation.ts              # SSRF guards, input sanitization, safe logging
├── src/
│   ├── charts/MarketCharts.tsx        # Recharts visualizations
│   ├── components/                    # AlertsDrawer, DemoBanner, ErrorBoundary
│   ├── context/AuthContext.tsx        # Firebase Auth + Demo Mode state
│   ├── layouts/DashboardLayout.tsx    # 11-item sidebar, search, theme toggle, top bar
│   ├── pages/                         # Auth, Overview, NewResearch, Analysis & Workspace views
│   ├── services/                      # firebase.ts, firestoreService.ts, apiClient.ts
│   ├── types/marketmind.ts            # Shared TypeScript interfaces
│   └── utils/dashboardMetrics.ts      # Pure metric selectors
├── tests/                             # Automated unit & API security tests
├── documentation/                     # API, schema, agent workflow & IBM Cloud guides
├── firebase-blueprint.json            # Firestore entity & path blueprint
├── firestore.rules                    # Hardened Firestore security rules
└── .env.example                       # Environment variable template (no secrets)
```

---

## 4. Environment Variables & Setup
Copy `.env.example` or set secrets in AI Studio's **Secrets** panel (never commit real secrets):

| Variable | Required For | Description |
| :--- | :--- | :--- |
| `WATSONX_API_KEY` | Live IBM Granite | IBM Cloud IAM API key (server-side only) |
| `WATSONX_PROJECT_ID` | Live IBM Granite | watsonx.ai Studio project ID |
| `WATSONX_URL` | Live IBM Granite | Regional endpoint, e.g. `https://us-south.ml.cloud.ibm.com` |
| `WATSONX_MODEL_ID` | Live IBM Granite | Supported Granite model ID, e.g. `ibm/granite-3-8b-instruct` |
| `WATSONX_API_VERSION` | Live IBM Granite | API version date, e.g. `2024-05-31` |
| `NEWS_API_KEY` | Optional News API | NewsAPI.org key for live news search |
| `APP_URL` | CORS / Deployment | Hosted application URL |

### Firebase Setup
- `firebase-applet-config.json` holds your provisioned web Firebase config and `firestoreDatabaseId`.
- Google Sign-In is enabled by default. To also use Email/Password sign-up/login, enable **Email/Password** under **Firebase Console -> Authentication -> Sign-in method**.
- Deploy security rules anytime with Firebase CLI (`firebase deploy --only firestore:rules`) or AI Studio's rules deployment.

### IBM Cloud & watsonx.ai Setup
1. Create an IBM Cloud account and provision a **watsonx.ai Studio** + **watsonx.ai Runtime** service instance in your preferred region (e.g., `us-south` Dallas or `eu-de` Frankfurt).
2. Create a watsonx.ai Project and note the **Project ID** from **Manage -> General**.
3. Create an **IBM Cloud IAM API Key** from **Manage -> Access (IAM) -> API keys**.
4. Verify which Granite model IDs (such as `ibm/granite-3-8b-instruct` or `ibm/granite-13b-instruct-v2`) are available in your region's Model Library, and set `WATSONX_MODEL_ID` accordingly.

---

## 5. Running & Testing Locally
```bash
# 1. Install dependencies
npm install

# 2. Start full-stack dev server (Express + Vite on port 3000)
npm run dev

# 3. Typecheck
npm run lint

# 4. Run automated test suite
npm test

# 5. Production build & run
npm run build
NODE_ENV=production npm start
```

---

## 6. Using Demo Mode
Click **Explore Demo Workspace** on the sign-in screen (or open `/?autostart=1`) to inspect the pre-built **Electric Scooter Market Research — India** project.
- Every view, chart, table, and PDF/CSV export displays the explicit banner:
  `DEMO DATA — Illustrative information, not verified live market data.`
- Demo Mode never claims IBM Granite generated the sample outputs.

---

## 7. Known Limitations & Future Improvements
- **Chart Image OCR**: Uploaded images/charts store user captions and file metadata transparently; automated chart digitizing requires adding a multimodal vision model endpoint.
- **Monitoring Cadence**: Alerts are triggered during research pipeline runs rather than background cron polling. Adding Cloud Scheduler / IBM Code Engine jobs would enable scheduled re-crawling.
- **IBM Cloud Deployment**: See `documentation/ARCHITECTURE_AND_DATABASE.md` for deploying the containerized Express + Vite build to **IBM Cloud Code Engine**.
