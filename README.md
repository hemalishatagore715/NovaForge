# NovaForge AI Cloud IDE

NovaForge is a production-ready, enterprise-grade AI-powered Cloud IDE. It provides developers with secure sandboxed environments to edit, compile, execute, sync, and deploy code online, backed by an extensible plugin ecosystem and the Gemini LLM co-development engine.

## 🚀 Features

- **Workspace Management**: Virtual file system with recursive index and Zustand client caches.
- **Advanced Code Runner**: Multi-language, secure, sandboxed code execution pipeline using BullMQ queues and Judge0 endpoints.
- **AetherAI Co-Developer**: LLM prompt strategies, dynamic dependency context aggregation, and cross-session conversation memory.
- **Static & Docker Deploys**: Plugin registry supporting serverless deploy hooks (Vercel, container orchestration).
- **Analytics & Telemetry**: Event-driven tracking logs measuring compiler results, active hours, and AI requests.

## 📂 Architecture and Monorepo Structure

```
nova-cloud-ide/
├── packages/
│   ├── frontend/             # React SPA (Vite, Tailwind, TypeScript)
│   │   ├── src/
│   │   │   ├── components/   # Base components (ThemeProvider)
│   │   │   ├── features/     # Monaco Editor, Sidebar, Terminals, AI helper
│   │   │   └── store/        # Zustand global store manager
│   │
│   └── backend/              # Node.js Express service
│       ├── src/
│       │   ├── core/         # Decoupled domain models & hooks definition
│       │   ├── infrastructure/ # DB schemas, Gemini providers, Sandboxes, queues
│       │   └── presentation/ # API Routes, middlewares, controllers
```

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v20 or later)
- MongoDB
- Redis (for BullMQ queues)

### Installation
1. Clone the project and install all monorepo workspace dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Copy the environment template configurations:
   ```bash
   cp .env.example .env
   cd packages/backend
   cp .env.example .env
   ```
3. Set your environment variables (e.g. `GEMINI_API_KEY`, `MONGO_URI`).

### Running Locally
Run the concurrent dev command to start the frontend Vite server and backend Express server:
```bash
npm run dev
```
- **Frontend client**: http://localhost:5173
- **Backend API service**: http://localhost:5000
