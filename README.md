# ReachInbox - Onebox Email Aggregator (Assignment Starter)
project structure
reachinbox-onebox-backend/
├── src/
│   ├── server.ts
│   ├── imap/
│   │   └── imapSync.ts
│   ├── elastic/
│   │   └── elasticClient.ts
│   ├── ai/
│   │   ├── classifier.ts
│   │   └── rag.ts
│   ├── integrations/
│   │   ├── slack.ts
│   │   └── webhook.ts
│   └── routes/
│       ├── emailRoutes.ts
│       └── aiRoutes.ts
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── .env.example
└── README.md

# ReachInbox Onebox Backend

This is a backend implementation for the ReachInbox Onebox assignment — a real-time IMAP email aggregator with AI categorization and search.

## 🚀 Features Implemented
- Real-time IMAP Sync (multiple accounts)
- Search with Elasticsearch
- AI categorization (Interested, Spam, etc.)
- Slack + Webhook integration
- Dockerized setup (Elasticsearch + Kibana + Qdrant)
- Ready REST APIs for frontend

## 🧰 Tech Stack
- **TypeScript + Express.js**
- **Elasticsearch + Kibana**
- **Qdrant Vector DB**
- **Slack + Webhook**
- **OpenAI / RAG**

## ⚙️ Setup Instructions

```bash
# 1️⃣ Install dependencies
npm install

# 2️⃣ Start backend services
docker-compose up -d

# 3️⃣ Run the backend
npm run dev


This repository is a starter/full scaffold for the ReachInbox Backend + simple frontend assignment.
It focuses on implementing the required features quickly and with clarity:
- Real-time IMAP sync (IDLE) for multiple accounts
- Store & search emails in Elasticsearch (Docker)
- Simple AI-based categorization (pluggable; placeholder rule-based + OpenAI example)
- Slack & webhook integration when an email is marked "Interested"
- Basic frontend that lists emails and shows categorization (simple static page)
- RAG / Vector DB: scaffolding + instructions (Pinecone / Weaviate / Milvus) — placeholder

> This is a functional starter. You will need to provide your IMAP account credentials and API keys in `.env`.
