# Design & Developer Guide

Reference for anyone working on this project. Covers the UI design system, architecture decisions, data flow, and how to extend the app.

---

## Table of contents

1. [Design system](#1-design-system)
2. [Architecture](#2-architecture)
3. [Data flow](#3-data-flow)
4. [Module reference](#4-module-reference)
5. [How to extend](#5-how-to-extend)
6. [Conventions](#6-conventions)

---

## 1. Design system

### Color palette

All colors are CSS custom properties defined in `css/styles.css`. Change a value there and it propagates everywhere.

| Token | Hex | Used for |
|---|---|---|
| `--bg-primary` | `#111111` | Page background |
| `--bg-secondary` | `#1a1a1a` | Input backgrounds, secondary surfaces |
| `--bg-card` | `#222222` | Exercise cards, panels |
| `--text-primary` | `#ffffff` | Headings, labels, card titles |
| `--text-secondary` | `#aaaaaa` | Subtitles, units, placeholder text |
| `--accent` | `#ff6b00` | Primary action color — buttons, active tab, rep numbers, focus rings |
| `--accent-alt` | `#39ff14` | Timer countdown display, sync indicator |
| `--border` | `#333333` | Card borders, dividers, input borders |
| `--success` | `#4caf50` | Done state on exercise cards, history goal hit |
| `--danger` | `#e53935` | Delete buttons, error messages |
| `--info` | `#2196f3` | Cloud sync badge |

### Typography

Font stack: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`

Inter is not bundled — it falls back to system fonts if not available. If you want to guarantee Inter, add a Google Fonts link to `index.html`.

| Use | Size | Weight |
|---|---|---|
| App title | `1.35rem` | 800 |
| Panel / card title | `1.05rem` | 800 |
| Exercise name | `0.95rem` | 700 |
| Rep number | `1.75rem` | 800 |
| Timer countdown | `2.2rem` | 800 |
| Body / labels | `0.85–0.9rem` | 500–600 |
| Badges / meta | `0.72–0.78rem` | 600–700 |

### Spacing & shape

| Token | Value | Used for |
|---|---|---|
| `--radius` | `14px` | Cards, panels, modals |
| `--radius-sm` | `8px` | Inputs, small buttons |
| Pill radius | `20–28px` | Tab buttons, auth buttons, timer buttons |

### Shadows

| Token | Value |
|---|---|
| `--shadow` | `0 4px 20px rgba(0,0,0,0.5)` — resting state on cards |
| `--shadow-hover` | `0 8px 32px rgba(255,107,0,0.15)` — on card hover |

### Transitions

| Token | Value |
|---|---|
| `--transition` | `0.25s cubic-bezier(0.4, 0, 0.2, 1)` — standard |
| `--transition-fast` | `0.15s ease` — hover states, checkbox |

### Animations

Defined as `@keyframes` in `styles.css`:

| Name | Used for |
|---|---|
| `fadeInUp` | Exercise cards on render, preset form, modal, achievement message |
| `fadeIn` | Warning / info banners |
| `pulse` | Syncing indicator in header |

Exercise cards get staggered `animation-delay` via `:nth-child(1–5)` rules (0ms → 200ms).

### Component patterns

**Primary button** — orange gradient, pill shape, subtle box-shadow:
```css
background: linear-gradient(135deg, var(--accent), #e05500);
border-radius: 22px;
box-shadow: 0 2px 10px rgba(255,107,0,0.3);
```

**Ghost button** — transparent background, colored border:
```css
background-color: transparent;
border: 1px solid var(--accent);
color: var(--accent);
```

**Danger button** — transparent with danger border, fills on hover:
```css
background-color: transparent;
border: 1px solid var(--danger);
color: var(--danger);
/* hover: */ background-color: var(--danger); color: #fff;
```

**Card** — gradient background, lifts on hover:
```css
background: linear-gradient(145deg, var(--bg-card), #1d1d1d);
border: 1px solid var(--border);
/* hover: */ border-color: var(--accent); transform: translateY(-3px);
```

**Done state on card** — muted opacity, green border tint:
```css
opacity: 0.55;
border-color: var(--success);
background: linear-gradient(145deg, rgba(76,175,80,0.05), var(--bg-card));
```

---

## 2. Architecture

No framework. No bundler. Ten plain JS files loaded in dependency order via `<script>` tags in `index.html`. All modules communicate through shared globals.

### Load order

```
state.js          → AppState
storage.js        → Storage, resetChecklistIfNewDay, initStateFromStorage
i18n.js           → TRANSLATIONS, t()
data/presets.js   → BUILT_IN_PRESETS
cloud-sync.js     → FIREBASE_ENABLED, initFirebase, CloudSync, persistAll, persistField
timer.js          → TimerManager
presets.js        → PresetManager
renderer.js       → Renderer, openVideoModal, closeVideoModal, buildYouTubeSearchUrl
events.js         → EventController, newWeek
app.js            → initApp (entry point)
```

Each file depends only on globals declared in files above it in this list.

**One exception:** `cloud-sync.js` calls `Renderer` inside async method bodies (`CloudSync.save`, `onSnapshot`). These only execute at runtime — well after all scripts have parsed — so the forward reference is safe.

### Why globals instead of ES modules

The app is served as static files with no build step. ES modules require either a bundler or a server that sets the correct MIME type and handles CORS. Plain globals work in any browser opening a local file or via any static host with zero configuration.

### Event handling

All click and change events use **delegation** — a single listener on `document` (and one on `#exercise-grid` for performance). Buttons carry a `data-action` attribute; `EventController.handleDocClick` switches on it. No inline `onclick` handlers anywhere.

---

## 3. Data flow

### Persistence decision tree

```
User action (check exercise, complete session, change target, etc.)
    │
    ├─ update AppState
    │
    ├─ logged in + Firebase enabled?
    │       ├─ YES → CloudSync.save()  (writes to Firestore, async)
    │       └─ NO  → Storage.saveAll() (writes to localStorage)
    │
    └─ re-render affected section
```

`persistAll()` in `cloud-sync.js` encapsulates this decision. Call it whenever AppState changes and you want it persisted.

For checklist and single-field saves (tab, language, target), the code also calls `Storage.save(key, value)` directly for the localStorage path, then `CloudSync.save()` for Firestore.

### Firestore data structure

```
/users
  /{uid}
    /data
      /main
        activePresetId:    string
        activeTab:         "warmup" | "strength"
        checklist:         { [exerciseId]: boolean }
        weeklyTarget:      number
        sessionsCompleted: number
        history:           Array<{ weekStart, target, completed }>
        customPresets:     Array<Preset>
        language:          "id" | "en"
        updatedAt:         Timestamp
```

### Daily checklist reset

`resetChecklistIfNewDay()` in `storage.js` compares today's ISO date against `wt_lastChecklistDate` in localStorage. If they differ, it clears `AppState.checklist`, saves `{}` to both localStorage and Firestore, and returns `true`.

It is called in three places to cover every code path:

| Where | When |
|---|---|
| `initStateFromStorage()` | App load, localStorage-only mode |
| `CloudSync.load()` | After sign-in loads cloud data |
| `onSnapshot` callback | When a real-time update arrives from another device |

If Firestore path triggers a reset, it immediately saves the empty checklist back to Firestore so other devices receive the cleared state.

### Weekly history

Each entry: `{ weekStart: "YYYY-MM-DD", target: number, completed: number }`.

`newWeek()` in `events.js` pushes the current week onto `AppState.history` (capped at 52 entries), resets `sessionsCompleted` to 0, and clears the checklist. The weekly tracker panel only shows on the Strength tab.

---

## 4. Module reference

### `js/state.js`
Declares `AppState` — the single source of truth. Never import or read from localStorage/Firestore directly in UI code; read from `AppState` instead.

Key fields:
```js
activePresetId    // which preset is selected
activeTab         // "warmup" | "strength"
checklist         // { [exerciseId]: boolean }
weeklyTarget      // number (1–14)
sessionsCompleted // number
history           // Array (max 52)
customPresets     // Array<Preset>
language          // "id" | "en"
activeTimers      // { [exerciseId]: TimerState } — runtime only, not persisted
currentUser       // Firebase User | null
isSyncing         // boolean — controls sync indicator in header
```

### `js/storage.js`
Thin wrapper around `localStorage`. All keys are prefixed `wt_` and listed in `Storage.KEYS`.

Key functions:
- `Storage.save(key, value)` — JSON-serialises and saves
- `Storage.load(key, default)` — parses and returns, or default if missing
- `Storage.saveAll(state)` — saves all AppState fields at once
- `initStateFromStorage()` — loads saved state into AppState on startup
- `resetChecklistIfNewDay()` — clears checklist if the calendar day changed

### `js/i18n.js`
Two locale objects (`id`, `en`) and a `t(key, ...params)` helper. Params are interpolated as `{0}`, `{1}`, etc.

To add a new string: add the key to both `id` and `en` objects, then call `t('yourKey')` in the renderer.

To add a new language: add a third locale object and update the toggle logic in `EventController.onLanguageToggle` and `Renderer.applyLanguage`.

### `js/data/presets.js`
Contains only `BUILT_IN_PRESETS`. No logic here — just data.

Exercise schema:
```js
{
  id:       string,   // unique, kebab-case, e.g. "str-pu"
  name:     string,   // display name
  category: "warmup" | "strength",
  type:     "reps" | "time",
  value:    number,   // rep count or seconds
  unit:     "reps" | "per side" | "seconds"
}
```

### `js/cloud-sync.js`
Owns Firebase initialisation and all Firestore operations.

Key exports:
- `FIREBASE_ENABLED` — `var` declared here, assigned in `app.js`
- `initFirebase()` — called once in `app.js`; returns bool
- `CloudSync.save()` — async, writes full AppState to Firestore
- `CloudSync.load()` — async, reads from Firestore into AppState
- `CloudSync.startListener()` — attaches `onSnapshot` for real-time sync
- `CloudSync.stopListener()` — detaches listener on sign-out
- `persistAll()` — Firestore if logged in, localStorage otherwise
- `persistField(key, value)` — saves one LS key + triggers Firestore batch

### `js/timer.js`
Manages per-exercise countdown timers stored in `AppState.activeTimers`.

Key methods:
- `TimerManager.init(id, seconds)` — registers a timer (idempotent)
- `TimerManager.start(id, onTick, onComplete)` — starts interval
- `TimerManager.pause(id)` — clears interval, keeps remaining time
- `TimerManager.reset(id)` — restores to initial duration
- `TimerManager.clearAll()` — stops all timers, used on tab/preset change

Timers are runtime-only — they are not persisted to localStorage or Firestore.

### `js/presets.js`
CRUD for workout presets.

- `PresetManager.getAll()` — built-ins + custom presets
- `PresetManager.getById(id)` — returns preset or undefined
- `PresetManager.add(name, exercises)` — validates, pushes to `AppState.customPresets`, persists
- `PresetManager.delete(id)` — rejects built-ins; falls back to first built-in if active preset is deleted

### `js/renderer.js`
All DOM writes. Never manipulates DOM outside this file (except the timer tick callback which updates a single text node directly for performance).

Key methods:
- `Renderer.renderAll()` — full re-render; call after any state change that affects multiple sections
- `Renderer.renderExerciseCards()` — re-renders only the grid
- `Renderer.renderWeeklyTracker()` — re-renders only the tracker panel
- `Renderer.renderHistory()` — re-renders only the history panel
- `Renderer.renderAuthSection()` — re-renders only the header auth area
- `Renderer.renderPresetForm(show)` — shows/hides the custom preset form

### `js/events.js`
Delegated event handling via `data-action` attributes. To add a new action:
1. Add `data-action="your-action"` to the element in `index.html` or in a renderer template
2. Add a `case 'your-action':` in `EventController.handleDocClick` (or `handleGridClick` for exercise card actions)
3. Implement the handler method on `EventController`

### `js/app.js`
Entry point. Responsibilities:
- Calls `initFirebase()` and assigns `FIREBASE_ENABLED`
- Calls `initStateFromStorage()` to hydrate AppState
- Shows degraded-mode banners if needed
- Calls `Renderer.renderAll()` and `EventController.init()`
- Sets up `_auth.onAuthStateChanged` to handle sign-in/sign-out

---

## 5. How to extend

### Add a built-in preset

Edit `js/data/presets.js`. Add an object to `BUILT_IN_PRESETS`:

```js
{
  id: "yoga",        // unique lowercase slug — used as storage key
  name: "Yoga",      // display name in the selector
  isBuiltIn: true,   // prevents deletion via UI
  exercises: [
    {
      id:       "yoga-ds",        // unique across ALL presets
      name:     "Downward Dog",
      category: "warmup",         // shows on Warm-Up tab
      type:     "time",
      value:    30,
      unit:     "seconds"
    },
    {
      id:       "yoga-wb",
      name:     "Warrior B",
      category: "strength",       // shows on Strength tab
      type:     "reps",
      value:    10,
      unit:     "per side"
    }
  ]
}
```

No other file needs to change.

### Add a new translation string

1. Add the key to both locales in `js/i18n.js`:
   ```js
   id: { ..., myNewLabel: "Teks bahasa Indonesia" },
   en: { ..., myNewLabel: "English text" }
   ```
2. Use it anywhere with `t('myNewLabel')`.

### Add a new persisted field

1. Add the field to `AppState` in `js/state.js`
2. Add a key constant to `Storage.KEYS` in `js/storage.js`
3. Add it to `Storage.saveAll()` and `Storage.loadAll()`
4. Add it to `CloudSync.save()`, `CloudSync.load()`, and the `onSnapshot` handler in `js/cloud-sync.js`

### Add a new UI section

1. Add the HTML container to `index.html`
2. Add a render method to `Renderer` in `js/renderer.js`
3. Call it from `Renderer.renderAll()`
4. Add any new button actions to `EventController` in `js/events.js`

### Add a new button action

1. Add `data-action="my-action"` to the button (in `index.html` or inside a renderer template string)
2. Add a case in `EventController.handleDocClick`:
   ```js
   case 'my-action': this.onMyAction(); break;
   ```
3. Implement `onMyAction()` on `EventController`

---

## 6. Conventions

### Naming

| Thing | Convention | Example |
|---|---|---|
| Exercise ID | `kebab-case`, prefixed by category | `warmup-hk`, `str-pl` |
| Custom exercise ID | `custom-{base36timestamp}-{index}` | `custom-lf3k2a-0` |
| Preset ID | `kebab-case` slug | `running`, `yoga-flow` |
| localStorage key | `wt_camelCase` | `wt_activePreset` |
| JS module globals | `PascalCase` for objects, `camelCase` for functions | `TimerManager`, `persistAll` |
| CSS classes | `kebab-case` | `exercise-card`, `btn-watch` |
| `data-action` values | `kebab-case` | `toggle-checklist`, `switch-tab` |

### Rules

- **Read state from `AppState`, never from the DOM.** The DOM is a reflection of state, not a source of truth.
- **Write state through the appropriate module.** Checklist → `onChecklistToggle`. Preset changes → `PresetManager`. Weekly data → `newWeek` or `onCompleteSession`.
- **Persist after every state mutation** using `persistAll()` or `Storage.save()` + `CloudSync.save()` as appropriate.
- **Re-render after every state mutation** using the most specific `Renderer.*` method available. Use `Renderer.renderAll()` only when multiple sections are affected.
- **No DOM manipulation outside `renderer.js`**, except the timer tick callback (direct `textContent` update for performance).
- **Exercise IDs must be globally unique** across all presets — built-in and custom. Custom IDs are timestamped to avoid collisions.
