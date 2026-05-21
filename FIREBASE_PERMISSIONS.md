# Firebase Permissions — ExamFlow AI

Deploy **all** rules after any change:

```bash
firebase deploy --only firestore,storage,firestore:indexes
```

## Firestore collections

| Collection | Who can read | Who can write |
|------------|--------------|---------------|
| `users/{uid}` | Owner only | Owner create/update |
| `questions/{id}` | Any signed-in user | Creator only |
| `tests/{id}` | Owner (`userId`) | Owner create/update/delete |
| `results/{id}` | Owner | Owner create only |
| `analytics/{uid}` | Owner | Owner create/update |
| `uploaded_tests/{id}` | Owner | Owner create/update/delete |
| `bookmarks/{id}` | Owner | Owner create/update/delete |

## Storage paths

| Path | Access |
|------|--------|
| `uploads/{userId}/**` | Owner read/write, max 25 MB |
| Everything else | Denied |

## Vercel server API (bypasses client rule issues)

Set these on Vercel:

```
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=
```

Routes using Admin SDK:

- `/api/user/bootstrap`
- `/api/tests/create`, `/api/tests/progress`
- `/api/results/*`
- `/api/questions/save`
- `/api/dashboard`
- `/api/uploaded-tests/create`, `/list`, `/[id]`, `/progress`

## Firebase Console checklist

1. **Authentication** → Enable Email + Google
2. **Authorized domains** → add `localhost`, your Vercel domain
3. **Firestore** → create database, deploy rules
4. **Storage** → enable, deploy rules
5. **Indexes** → deploy `firebase/firestore.indexes.json`

## Common errors

| Error | Fix |
|-------|-----|
| `Missing or insufficient permissions` | Deploy Firestore rules; set `FIREBASE_ADMIN_*` on Vercel |
| Storage upload denied | `firebase deploy --only storage` |
| `index required` | `firebase deploy --only firestore:indexes` |
| Google login fails on Vercel | Add domain to Authorized domains |
