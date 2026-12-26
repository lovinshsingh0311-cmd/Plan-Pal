# PlanPal

PlanPal is an AI-powered event planning web application built with **React**, **TypeScript**, **Tailwind CSS**, and **TanStack Start**. Powered by **Google Gemini** (`@google/genai`), it walks through a live 6-step planning workflow and generates structured, editable event plans tailored for budgets in Indian Rupees (₹).

**Live Demo:** [plan-pal-lake.vercel.app](https://plan-pal-nine.vercel.app/)

---

## Features

- **Guided Event Input Form**
  - Event type, future event date, city, guest count, total budget (₹), optional theme/vibe (with quick-select chips: *Elegant & classy*, *Fun & colorful*, *Cozy & intimate*, *Modern & minimal*), and special requirements.
  - Validates inputs client-side and server-side (rejects past or invalid dates).

- **Live 6-Step AI Agent Timeline**
  Each step updates in real time with status (`pending`, `running`, `done`) and a brief decision summary:
  1. **Understand your event** — Checks requirements, detects conflicts (such as budget vs. guest count), and suggests practical fixes.
  2. **Make every rupee count** — Builds a balanced INR budget breakdown (Venue, Food, Decor, Entertainment, Misc) with a visual chart.
  3. **Get the little things done** — Generates a task checklist with realistic deadlines counting backward from the event date.
  4. **Set the day in motion** — Creates an hour-by-hour event-day schedule.
  5. **Spread the excitement** — Writes ready-to-send WhatsApp and Email invitation drafts with copy buttons.
  6. **Check every last detail** — Performs a final self-review of the plan and flags potential risks.

- **Collapsible Plan View & Interactive Checklist**
  - Clean, collapsible sections for reviewing every part of the plan.
  - Tick off checklist tasks as you prepare; completion state is preserved across targeted refinements and saved with the plan.

- **Targeted Chat Refinements**
  - Refine an existing plan with natural requests (for example, *"cut budget by 20%"*, *"add a DJ"*, *"make it more luxurious"*).
  - Returns schema-validated patches that update **only the affected sections** and explain what changed, leaving unrelated sections and checked tasks intact.

- **Saved Plans & Sign-In**
  - Anyone can generate and refine plans without signing in.
  - Signed-in users can save plans, browse paginated past plans, reload them, and keep checklist progress stored privately with owner-scoped access control.

- **PDF Export**
  - Download the complete generated event plan as a PDF directly in the browser using `jsPDF`.

---

## AI Reliability & Architecture

- **Private Server-Side AI Calls:** Google Gemini runs exclusively inside TanStack Start server functions (`src/lib/planner.server.ts`). The API key is never exposed to the browser via `VITE_` variables.
- **Structured JSON Outputs:** Every step response and refinement patch is requested as structured JSON and validated with shared **Zod** schemas (`src/lib/planner.ts`).
- **Bounded Retry & Model Fallback:** If the primary model returns a `503` (temporarily unavailable), PlanPal retries once and falls back across backup Flash models within a single 60-second deadline per step:
  1. `gemini-3.8-flash` (primary, retried once)
  2. `gemini-3.5-flash` (backup)
  3. `gemini-2.5-flash` (backup)
- **Preserved Progress on Errors:** If a step fails or times out, previously completed steps remain intact so you don't lose work.
- **Non-blocking Errors:** Auth, quota, and filtered-output errors fail immediately instead of retrying blindly.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | TanStack Start v1, React 19, TanStack Router, TanStack Query |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4, Radix UI primitives, Lucide icons |
| AI SDK | `@google/genai` (Google Gemini Flash models) |
| Validation | Zod v4 |
| Charts & PDF | Recharts, jsPDF |
| Build & Tooling | Vite, ESLint, Prettier, Vitest |
| Auth & Storage | Lovable Cloud (optional for saving plans & checklist sync) |

---

## Getting Started

### 1. Prerequisites
- Node.js (LTS recommended)
- A [Google AI Studio](https://aistudio.google.com/) API key for Gemini

### 2. Install Dependencies
```bash
git clone <your-repository-url>
cd <your-repository-name>
npm install
```

### 3. Configure Environment Variables
Set the following server-side environment variable locally or in your hosting dashboard:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key
```

> **Important:** Do **not** name this `VITE_GEMINI_API_KEY`. It must stay server-side so your key is never bundled into client JavaScript.

### 4. Run Locally
```bash
npm run dev
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Build the production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run the automated Vitest suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run lint` | Run ESLint across the project |
| `npm run format` | Format files with Prettier |

---

## Deploying to Vercel

1. Push this repository to GitHub and import it into Vercel.
2. Open **Project Settings → Environment Variables**.
3. Add `GEMINI_API_KEY` with your Google AI Studio API key (enable it for **Production**).
4. Redeploy so the latest deployment picks up the environment variable.

---

## Project Structure

```text
src/
├── routes/
│   ├── __root.tsx          # Root HTML shell, fonts, metadata, global toaster
│   └── index.tsx           # Landing page, planning form, 6-step timeline, results & chat
├── lib/
│   ├── planner.ts          # Shared Zod schemas, step definitions, validation & patch helpers
│   ├── planner.server.ts   # Server-side Gemini client, structured JSON calls & fallback logic
│   ├── planner.functions.ts# TanStack Start server functions (planStep, refine, save/list/load)
│   └── pdf.ts              # Client-side jsPDF export generator
├── test/
│   ├── planner.test.ts     # Date validation, budget, deadline & patch isolation tests
│   ├── planner-ai.test.ts  # Mocked Gemini retry, fallback & timeout tests
│   └── app-routing.test.tsx# Routing tests
└── styles.css              # Design tokens and responsive PlanPal styles
```

---

## Testing

The automated test suite uses **Vitest** with mocked Gemini calls so tests run quickly without consuming API quota:

```bash
npm run test
```

It covers input/date validation, budget calculations, checklist preservation during refinements, targeted patch isolation, retry/fallback ordering on `503` responses, and the shared 60-second timeout deadline.

---

## Notes & Limitations

- All generated prices and vendor suggestions are AI-generated estimates in INR, not verified vendor quotes or confirmed bookings.
- PlanPal does not send invitations or contact vendors directly; copy the generated WhatsApp or email drafts to share them.
- Live Gemini generation, signed-in plan saving, and PDF download have not been run end-to-end in an automated browser pass since the latest fallback update.
