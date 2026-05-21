# Deploy ExamFlow AI to GitHub + Vercel

Large folders (`node_modules`, `.next`) must **not** be uploaded. Git only needs source code.

## 1. Push to GitHub (without huge files)

### Option A — GitHub Desktop (recommended)

1. Install [GitHub Desktop](https://desktop.github.com/).
2. **File → Add Local Repository** → select `NEETAce` folder.
3. Confirm `.gitignore` excludes `node_modules`, `.next`, `.env.local`.
4. Commit with message e.g. `ExamFlow: utils fix, Google auth, daily tracker`.
5. **Publish repository** (or Push origin).

### Option B — ZIP upload (small repos only)

1. Delete `node_modules` and `.next` from the folder first.
2. Zip the project and upload via GitHub **Add file → Upload files** (GitHub limits ~100MB per push).

### Required source files for Vercel build

These must be in the repo (build fails if missing):

- `lib/utils.ts`
- `lib/utils-core.ts`
- `lib/utils/index.ts`
- `lib/cn.ts`
- `lib/format-time.ts`
- `lib/daily-activity.ts`

## 2. Vercel

1. [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. Framework: **Next.js** (auto-detected).
3. Add environment variables (see `VERCEL.md`):

| Variable | Required |
|----------|----------|
| `NEXT_PUBLIC_FIREBASE_*` | Yes |
| `FIREBASE_ADMIN_PROJECT_ID` | Yes (server APIs) |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Yes |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Yes (paste key with `\n` newlines) |
| `OPENROUTER_API_KEY` | Optional (AI questions) |

4. Deploy. Build command: `next build` (default).

## 3. Google Sign-In on production

1. Firebase Console → **Authentication** → **Sign-in method** → enable **Google**.
2. **Authentication** → **Settings** → **Authorized domains** → add:
   - `your-app.vercel.app`
   - Your custom domain (if any)
3. No code change needed on Vercel: redirect sign-in is used automatically (not popup).

## 4. Firestore rules

From project root (with Firebase CLI):

```bash
firebase deploy --only firestore,storage,firestore:indexes
```

## 5. Daily question tracker

- Shown on **Dashboard** after completing any CBT or scored OMR test.
- **Last activity** time format: `17:31:57` (24h clock).
- Synced to Firestore `analytics` when `FIREBASE_ADMIN_*` is set on Vercel.

## Troubleshooting

| Error | Fix |
|-------|-----|
| `Can't resolve '@/lib/utils'` | Commit all `lib/utils*` and `lib/cn.ts`, `lib/format-time.ts` files |
| Google login loops / fails | Add Vercel URL to Firebase Authorized domains |
| Permission denied on save | Deploy Firestore rules + set admin env vars on Vercel |
| Upload too large for GitHub | Never commit `node_modules` or `.next` |
