# DevLog

DevLog is a task tracker with AI agent features.  
You can create, edit, filter, and delete tasks, then use AI to:

- prioritize your current task list with reasoning
- decompose a single task into actionable subtasks (or get a clarifying question when input is too vague)

## Tech Stack

- Next.js 14 (App Router)
- Prisma ORM
- SQLite
- Anthropic SDK
- Tailwind CSS

## Setup

1. Clone the repository:

   ```bash
   git clone <your-repo-url>
   cd devlog
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy environment template and fill in your API key:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   Then open `.env` and set:

   - `ANTHROPIC_API_KEY` to your Anthropic key
   - `DATABASE_URL` (default SQLite value already works for local dev)

4. Run database migrations:

   ```bash
   npx prisma migrate dev
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000)

## Architecture

- `app/api/` contains all server API routes:
  - task CRUD routes
  - AI routes (`/api/ai/prioritize` and `/api/ai/decompose`)
- `lib/prisma.ts` exports a shared Prisma client for database access.
- `lib/anthropic.ts` exports a shared Anthropic client used by AI API routes.
- `app/page.tsx` is the main task tracker UI (filters, modals, task cards, AI actions).

## AI Features

### Prioritize (`POST /api/ai/prioritize`)

- Sends the current list of tasks to Claude.
- Claude returns a prioritized order with short reasoning per task.
- UI shows this in a dedicated modal panel.

### Decompose (`POST /api/ai/decompose`)

- Sends a single task (`taskId`, `title`, `description`) to Claude.
- Claude returns either:
  - `subtasks` (3-5 concrete next steps), or
  - `clarification` (one question if the task is too vague)
- UI shows subtasks as a checklist or displays the clarification question with possibility to answer in the input field for further subtasks return.

## Storage Choice

This project uses SQLite through Prisma because it is simple, local-first, and requires no external database setup.  
It is a good fit for local development, demos, and single-user use cases.

## Known Limitations

- Single-user app design (no multi-tenant separation).
- No authentication or authorization.
- AI responses are not deterministic and depend on model quality/prompting.
- AI output is validated, but generated task reasoning/subtasks can still be imperfect.
