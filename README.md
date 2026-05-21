# ExamFlow AI

**Smart Exams. Smarter Analysis.**

Production-grade online exam platform with two modes:

1. **AI Question Generator** — OpenRouter-powered MCQs (subject, chapter, difficulty, count)
2. **PDF/DOC OMR** — Upload question papers, auto-extract MCQs, split-view PDF + OMR panel

Also includes NEET-style **CBT mock tests**, analytics, bookmarks, and real-time sync.

## Tech Stack

- Next.js 15 + TypeScript
- Tailwind CSS + shadcn/ui + Framer Motion
- Firebase Auth + Firestore + Storage
- OpenRouter AI API
- PDF.js + Mammoth (PDF/DOCX parsing)
- Zustand + Recharts

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill Firebase + OpenRouter keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

See `.env.example`:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_FIREBASE_*` | Client Firebase config |
| `OPENROUTER_API_KEY` | AI question generation |
| `FIREBASE_ADMIN_*` | Server APIs on Vercel (optional locally) |

## Two Exam Modes

### Mode 1 — AI Generator (`/generate`)

- Select subject, difficulty, chapter/topic, question count
- Strict JSON MCQs with explanations
- Saved to Firestore `questions` collection

### Mode 2 — PDF OMR (`/upload`)

1. Upload **PDF** or **DOCX** (questions only)
2. System extracts numbered MCQs + options
3. Optional **answer key** PDF for auto-scoring
4. **Split UI** at `/omr/[testId]`:
   - **Left:** PDF viewer (zoom, pages)
   - **Right:** OMR panel (A/B/C/D, palette, timer, submit)

## Permissions (fix “insufficient permissions”)

See **[FIREBASE_PERMISSIONS.md](./FIREBASE_PERMISSIONS.md)** for the full matrix and deploy commands.

```bash
firebase deploy --only firestore,storage,firestore:indexes
```

## Firebase Setup

### Auth

Enable **Email/Password** and **Google** in Firebase Console → Authentication.

Add your domain under **Authorized domains** (e.g. `your-app.vercel.app`).

### Firestore

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore
```

Collections: `users`, `tests`, `results`, `analytics`, `questions`, `uploaded_tests`, `bookmarks`

### Storage

Enable **Firebase Storage**, then:

```bash
firebase deploy --only storage
```

Upload path: `uploads/{userId}/{testId}.pdf`

### Composite index

Deploy indexes (includes `uploaded_tests` by `userId` + `createdAt`):

```bash
firebase deploy --only firestore:indexes
```

### Vercel (production)

Set all env vars from `.env.example`, especially:

- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY`

See `VERCEL.md` for details.

## OpenRouter Setup

1. Create account at [openrouter.ai](https://openrouter.ai)
2. Generate API key → `OPENROUTER_API_KEY` in `.env.local`
3. Optional: `OPENROUTER_PRIMARY_MODEL=google/gemini-2.0-flash-001`

## Deployment

```bash
npm run build
```

Deploy to Vercel:

1. Connect GitHub repo
2. Add environment variables
3. Deploy Firestore + Storage rules
4. Add Vercel domain to Firebase Authorized domains

## Project Structure

```
app/
  upload/          # PDF/DOC upload & parsing
  omr/[testId]/    # Split-view OMR exam
  generate/        # AI question generator
  test/            # CBT mock tests
  dashboard/       # Stats + both modes
components/omr/    # PDF viewer, OMR panel
lib/
  document-parser.ts
  question-extractor.ts
  answer-key-parser.ts
services/
  uploaded-tests.ts
  storage.ts
```

## Keyboard Shortcuts (OMR)

- `1`–`4` — Select option A–D
- `←` / `→` — Previous / next question
- `M` — Mark for review

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |

## License

MIT
