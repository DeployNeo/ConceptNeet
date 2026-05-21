# Deploy NEETAce on Vercel

## 1. Firebase Authorized Domains (fixes Google OAuth warning)

1. [Firebase Console](https://console.firebase.google.com/) → **Authentication** → **Settings** → **Authorized domains**
2. Click **Add domain**
3. Add: `neet-ace.vercel.app`
4. Add any custom domain you use on Vercel

Without this, Google sign-in fails on production (email/password still works).

## 2. Vercel Environment Variables

In Vercel → Project → **Settings** → **Environment Variables**, add:

| Variable | Source |
|----------|--------|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web app config |
| `OPENROUTER_API_KEY` | openrouter.ai |
| `FIREBASE_ADMIN_PROJECT_ID` | Service account JSON `project_id` |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Service account JSON `client_email` |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Service account JSON `private_key` (paste with `\n` for newlines) |

**Admin credentials are required on Vercel.** The app uses secure server APIs (`/api/tests/create`, `/api/results/save`, `/api/dashboard`) so Firestore works even when client security rules are misconfigured.

### Get Admin credentials

1. Firebase Console → **Project settings** → **Service accounts**
2. **Generate new private key** → download JSON
3. Map fields to env vars above

For `FIREBASE_ADMIN_PRIVATE_KEY` on Vercel, paste the full key including:

```
-----BEGIN PRIVATE KEY-----
...
-----END PRIVATE KEY-----
```

Or use `\n` escaped single-line format.

## 3. Deploy Firestore Rules (recommended)

```bash
firebase login
firebase use YOUR_PROJECT_ID
firebase deploy --only firestore
```

Rules file: `firebase/rules.firestore`

## 4. Redeploy Vercel

After env vars are set, **Redeploy** the project.

## 5. Verify

1. Sign in with **email/password** (works without Google domain setup)
2. Start a test from dashboard
3. Submit test — should save without permission errors
4. Dashboard should load stats (polls every 8s on Vercel)
