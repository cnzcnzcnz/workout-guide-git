# Workout Tracker

A single-page workout tracker for running, cycling, and home training. No framework, no bundler — plain HTML, CSS, and JavaScript served by Nginx or Cloudflare Pages.

**Features**

- Two built-in workout presets (Running, Cycling / General Home), each with warmup and strength tabs
- Per-exercise countdown timers and rep displays
- Checkbox to mark each exercise done; resets automatically the next day
- Weekly session tracker with progress bar and 52-week history
- Custom preset builder — add, save, and delete your own workouts
- Google Sign-In via Firebase Auth with real-time Firestore sync across devices
- Falls back to localStorage-only mode when Firebase is not configured
- ID / EN language toggle

---

## Project structure

```
WorkoutGuide/
├── index.html                  # App shell — HTML layout and script imports only
├── css/
│   └── styles.css              # All styles
├── js/
│   ├── state.js                # AppState — single source of truth
│   ├── storage.js              # localStorage read/write + daily checklist reset
│   ├── i18n.js                 # Translation dictionary + t() helper
│   ├── data/
│   │   └── presets.js          # BUILT_IN_PRESETS data — add new presets here
│   ├── cloud-sync.js           # Firebase init, CloudSync, persistAll
│   ├── timer.js                # Per-exercise countdown timer
│   ├── presets.js              # PresetManager CRUD
│   ├── renderer.js             # All DOM rendering
│   ├── events.js               # Delegated event handling
│   └── app.js                  # Entry point — wires everything on DOMContentLoaded
├── firebase-config.js          # Firebase credentials — gitignored, never committed
├── firebase-config.example.js  # Template for local dev
├── build.sh                    # Cloudflare Pages build script — writes firebase-config.js from env vars
├── logo.svg
├── nginx.conf                  # Nginx config for Docker (SPA fallback + gzip + security headers)
├── Dockerfile                  # Nginx Alpine image
└── docker-compose.yml          # Runs the container on port 9999
```

---

## Local development

No install step needed. The app is plain static files.

**Without Firebase (localStorage only)**

Open `index.html` directly in a browser. Data is saved to localStorage and cleared on the next day for the checklist.

**With Firebase**

1. Copy the template and fill in your project credentials:
   ```sh
   cp firebase-config.example.js firebase-config.js
   ```
2. Edit `firebase-config.js` with your values from the [Firebase console](https://console.firebase.google.com/).
3. Open `index.html` in a browser.

`firebase-config.js` is listed in `.gitignore` and will never be committed.

---

## Adding a new built-in preset

Open `js/data/presets.js` and add an object to `BUILT_IN_PRESETS`:

```js
{
  id: "yoga",           // unique lowercase slug
  name: "Yoga",
  isBuiltIn: true,      // prevents deletion via UI
  exercises: [
    {
      id:       "yoga-ds",
      name:     "Downward Dog",
      category: "warmup",     // "warmup" or "strength"
      type:     "time",       // "time" or "reps"
      value:    30,
      unit:     "seconds"     // "seconds", "reps", or "per side"
    },
    // ...
  ]
}
```

---

## Deployment

### Cloudflare Pages

1. Push the repo to GitHub (or any Git provider).
2. Create a new project in [Cloudflare Pages](https://pages.cloudflare.com/) and connect the repo.
3. Set the build configuration:

   | Setting | Value |
   |---|---|
   | Build command | `sh build.sh` |
   | Build output directory | `/` |

4. Add environment variables under **Settings → Environment variables**:

   | Variable | Description |
   |---|---|
   | `FIREBASE_API_KEY` | Firebase API key |
   | `FIREBASE_AUTH_DOMAIN` | e.g. `your-project.firebaseapp.com` |
   | `FIREBASE_PROJECT_ID` | e.g. `your-project` |
   | `FIREBASE_STORAGE_BUCKET` | e.g. `your-project.appspot.com` |
   | `FIREBASE_MESSAGING_SENDER_ID` | Numeric sender ID |
   | `FIREBASE_APP_ID` | Firebase app ID |

5. Deploy. `build.sh` runs on Cloudflare's build worker, writes `firebase-config.js` from the env vars, and the generated file is served as part of the deployment. It is never stored in the repo.

If none of the env vars are set (e.g. on a preview branch), `build.sh` writes a disabled stub and the app runs in localStorage-only mode.

### Docker

```sh
# Build and run
docker build -t workout-tracker .
docker run -d -p 9999:80 workout-tracker

# Or with docker-compose
docker-compose up -d
```

Access at `http://localhost:9999`.

The Dockerfile expects `firebase-config.js` to exist at build time. Either create it from the example template before building, or uncomment the volume mount in `docker-compose.yml` to inject it at runtime without rebuilding:

```yaml
volumes:
  - ./firebase-config.js:/usr/share/nginx/html/firebase-config.js:ro
```

---

## Firebase setup

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a project.
2. Enable **Authentication → Google** sign-in provider.
3. Enable **Firestore Database** in production mode.
4. Add a Firestore security rule so users can only read and write their own data:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

5. Add your deployment domain (e.g. `your-project.pages.dev`) to **Authentication → Authorized domains**.

---

## Data storage

| Mode | Where data lives |
|---|---|
| Not signed in | `localStorage` — 9 keys prefixed `wt_` |
| Signed in | Firestore at `users/{uid}/data/main`, with a real-time listener |

Signing in merges cloud data into the local state. Signing out falls back to localStorage.

The daily checklist resets automatically when the app is opened on a new day. Weekly session count and history are preserved across resets.
