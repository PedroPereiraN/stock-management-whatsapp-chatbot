# 📦 AI WhatsApp Inventory Manager

A lightweight, **AI-powered backend** designed for seamless inventory and stock management directly through **WhatsApp**. This system is specifically optimized for Portuguese speakers and the Brazilian market, offering a conversational interface that replaces complex ERP dashboards.

## 🚀 Getting Started

This project uses **Docker Compose** to orchestrate the business logic, database, cache, and WhatsApp integration (via Evolution API).

### 1. Prerequisites
* [Docker](https://www.docker.com/get-started) & [Docker Compose](https://docs.docker.com/compose/install/) installed.
* An API Key from [Google Gemini](https://aistudio.google.com/) or [OpenAI](https://platform.openai.com/).
* A WhatsApp account to link with the Evolution API.

### 2. Environment Configuration
1.  Navigate to the `app/` directory.
2.  Create your local environment file from the template:
    ```bash
    cp .env.example .env
    ```
3.  Open the `.env` file and fill in your credentials (`GEMINI_API_KEY`, `EVOLUTION_API_KEY`, etc.).

### 3. Deployment
From the **root** directory (where the `docker-compose.yaml` is located), run:

```bash
docker-compose up -d
```

This will pull and start the following services:

    App (Node.js/pnpm): The core business logic and AI orchestration (Port 4000).

    Evolution API: High-performance WhatsApp integration (Port 8080).

    PostgreSQL: Relational database for persistent storage (Port 5432).

    Redis: Caching layer for Evolution API performance (Port 6379).

    pgAdmin: Visual GUI for database management (Port 5050).

4. Service Access & Credentials
Service	URL	Credentials (Default)
Backend API	http://localhost:4000	N/A
Evolution API	http://localhost:8080	API Key: CHATBOT_EVOLUTION
pgAdmin	http://localhost:5050	email@email.com / password@123
🛠 Useful Commands

Monitor application logs:
```Bash
docker-compose logs -f app
```



Stop all services:

```Bash
docker-compose down
```


Rebuild and Restart the Backend (after code changes):
```Bash
docker-compose up -d --build app

```



🏗 Project Structure

    /app: TypeScript source code and logic.

    docker-compose.yaml: Infrastructure orchestration.

    .gitignore: Protection for sensitive files like .env and node_modules.

Note: The AI assistant is fine-tuned to handle natural language requests in Portuguese, making it easy for Brazilian shop owners to manage stock via voice or text on "Zap Zap". 🇧🇷
