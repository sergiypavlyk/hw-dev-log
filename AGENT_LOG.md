# AGENT_LOG.md

Honest log of how I worked with AI coding agents on this project.

---

## Session 1 — Project scaffolding

**Agent used:** Cursor

**What I asked:**
- Initialize Next.js 14 with App Router
- Configure Prisma + SQLite with Task model
- Install Anthropic SDK
- Create CRUD API routes for tasks
- Add .env.example and README

**What it generated:**
- Full project structure with all API routes
- Prisma schema with Task model, status/priority enums
- Prisma client singleton at lib/prisma.ts
- Anthropic client at lib/anthropic.ts
- README with setup instructions

**What I changed manually:**

**Observations:**
- Build passed on first try, lint clean
- Validation for status/priority included automatically


## Session 2 — Task tracker UI

**Agent used:** Cursor

**What I asked:**
- Build full task tracker UI in app/page.tsx
- Task cards with title, description, status/priority badges, createdAt
- Filter bar by status and priority
- Add Task modal with form (POST)
- Edit Task modal prefilled (PUT)
- Delete with confirm dialog (DELETE)
- Tailwind only, no external UI libraries

**What it generated:**
- Complete page.tsx with all functionality in one file
- Loading state, empty state, error banner
- Filters wired to API query params

**What I changed manually:**

**Observations:**
- Lint passed clean on first try
- All CRUD operations wired correctly to API routes


## Session 3 — AI-powered routes

**Agent used:** Cursor

**What I asked:**
- Create POST /api/ai/prioritize — analyzes task list, returns prioritized order with reasoning
- Create POST /api/ai/decompose — breaks single task into subtasks, asks clarification if vague
- Both routes use Anthropic SDK, handle errors as 400/500

**What it generated:**
- Both routes with strict JSON parsing of Claude output
- Response shape validation before returning
- Proper error handling

**What I changed manually:**

**Observations:**
- Claude output parsed as strict JSON — potentially fragile if model returns unexpected format
- Decompose route handles vague tasks elegantly with clarification flow


## Session 4 — AI features integrated into UI

**Agent used:** Cursor

**What I asked:**
- Add "✨ Prioritize with AI" button near filter bar
- Add "🔍 Decompose" button on each task card
- Modals for AI results: prioritized list with reasoning, subtasks checklist or clarification
- Per-button loading states, error handling via existing banner

**What it generated:**
- Full AI UI integration in existing page.tsx
- Separate loading state per decompose button
- Two distinct modal types depending on AI response shape

**What I changed manually:**

**Observations:**
- Agent correctly reused existing modal/error patterns instead of inventing new ones
- Per-button loading state is a nice UX detail — agent added it without being asked explicitly


## Session 5 — Manual QA and final review

**Agent used:** Cursor (fix) + manual testing

**What I tested:**
- Full CRUD flow (create, edit, delete)
- Filters by status and priority
- AI prioritize with real tasks
- AI decompose — subtasks and clarification flows
- Cold start from npm install

**Issues found:**
- AI routes returned 404 — wrong model name (`claude-3-5-sonnet-latest` does not exist)
- Anthropic API key not set initially — caused authentication error on first run
- Model name `claude-3-5-sonnet-20241022` and `claude-3-haiku-20240307` both returned 404 — not available on new accounts
- Claude returned JSON wrapped in markdown code fences — caused `JSON.parse` to throw

**Fixed manually:**
- Purchased $5 Anthropic API credits and generated real API key
- Tested models directly via Node.js fetch to find one that works
- Updated both AI routes to use `claude-haiku-4-5-20251001`
- Asked Cursor to strip markdown code fences before JSON.parse in both routes

**Observations:**
- Clarification flow works correctly — agent asks a question when task description is vague
- However, UI has no input field to answer the clarification question — user has no way to continue the conversation inline
- Decision: add clarification reply input to decompose modal in Session 6

**Final state:** in progress — clarification UX improvement pending


## Session 6 — Clarification UX improvement

**Agent used:** Cursor

**What I asked:**
- Update decompose modal to handle clarification loop in UI
- Show clarification question + text input + "Submit answer" button
- Re-send decompose request with original description + user's answer appended
- If subtasks returned — show checklist normally
- If clarification again — keep clarification UI active
- Add loading state for submit button
- Reset clarification state cleanly on modal close

**What it generated:**
- Full clarification loop in existing decompose modal
- Clean state reset on close
- Loading state "Submitting..." on follow-up request

**Issues found:**
- Clarification input field not cleared after "Submit answer" click — user sees stale text while waiting for response

**Fixed manually:**
- Asked Cursor to clear the clarification input immediately on submit button click

**Observations:**
- Clarification flow feels like a real conversation with the agent
- Second request correctly appends user answer to description — no backend changes needed

**Final state:** ready to submit
