// ================================================================
// CLOUD SYNC — Firestore read / write + real-time listener
// Depends on: state.js (AppState), storage.js (Storage)
// Firebase SDK globals: firebase, _db, _auth (set by app.js)
// ================================================================

// These are set by app.js after Firebase initialises.
let _firebaseApp = null;
let _auth        = null;
let _db          = null;
let _firestoreUnsubscribe = null;

// ----------------------------------------------------------------
// Firebase initialisation
// initFirebase() is called by app.js; the result is stored in
// FIREBASE_ENABLED so renderer.js and events.js can read it
// without depending on app.js.
// ----------------------------------------------------------------

// Declared here so all later files can read it at call time.
// Set to its final value by app.js via: FIREBASE_ENABLED = initFirebase()
// (var allows reassignment from app.js in the same global scope)
var FIREBASE_ENABLED = false;

function initFirebase() {
  try {
    if (typeof FIREBASE_CONFIG === 'undefined') {
      console.warn('[Firebase] firebase-config.js not found. Firebase disabled.');
      return false;
    }
    if (!FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.startsWith('GANTI')) {
      console.warn('[Firebase] Config not filled in. Firebase disabled.');
      return false;
    }
    _firebaseApp = firebase.initializeApp(FIREBASE_CONFIG);
    _auth        = firebase.auth();
    _db          = firebase.firestore();
    return true;
  } catch(e) {
    console.error('[Firebase] Init failed:', e);
    return false;
  }
}

// ----------------------------------------------------------------
// CloudSync
// Data structure in Firestore:
//   /users/{uid}/data/main → { activePresetId, activeTab, checklist,
//                              weeklyTarget, sessionsCompleted,
//                              history, customPresets, language }
// ----------------------------------------------------------------
const CloudSync = {
  _ref() {
    if (!_db || !AppState.currentUser) return null;
    return _db.collection('users')
              .doc(AppState.currentUser.uid)
              .collection('data')
              .doc('main');
  },

  async save() {
    const ref = this._ref();
    if (!ref) return;
    AppState.isSyncing = true;
    Renderer.renderAuthSection();
    try {
      await ref.set({
        activePresetId:    AppState.activePresetId,
        activeTab:         AppState.activeTab,
        checklist:         AppState.checklist,
        weeklyTarget:      AppState.weeklyTarget,
        sessionsCompleted: AppState.sessionsCompleted,
        history:           AppState.history,
        customPresets:     AppState.customPresets,
        language:          AppState.language,
        updatedAt:         firebase.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    } catch(e) {
      console.warn('[Firestore] save failed:', e);
    } finally {
      AppState.isSyncing = false;
      Renderer.renderAuthSection();
    }
  },

  async load() {
    const ref = this._ref();
    if (!ref) return;
    try {
      const snap = await ref.get();
      if (!snap.exists) return; // first-time user — no cloud data yet
      const d = snap.data();
      if (d.activePresetId)                                        AppState.activePresetId    = d.activePresetId;
      if (d.activeTab === "warmup" || d.activeTab === "strength")  AppState.activeTab         = d.activeTab;
      if (typeof d.weeklyTarget === "number" && d.weeklyTarget >= 1) AppState.weeklyTarget    = d.weeklyTarget;
      if (typeof d.sessionsCompleted === "number")                 AppState.sessionsCompleted = d.sessionsCompleted;
      if (Array.isArray(d.history))                                AppState.history           = d.history;
      if (Array.isArray(d.customPresets))                          AppState.customPresets     = d.customPresets;
      if (d.language === "id" || d.language === "en")              AppState.language          = d.language;
      // Load checklist from cloud, then apply the daily reset check.
      // If the day has changed since the data was saved, resetChecklistIfNewDay()
      // discards the cloud checklist and writes an empty one back to localStorage.
      if (d.checklist && typeof d.checklist === "object")          AppState.checklist         = d.checklist;
      const wasReset = resetChecklistIfNewDay();
      // If reset, push the empty checklist back to Firestore so other devices
      // also get the cleared state on their next sync.
      if (wasReset) CloudSync.save();
    } catch(e) {
      console.warn('[Firestore] load failed:', e);
    }
  },

  startListener() {
    const ref = this._ref();
    if (!ref) return;
    if (_firestoreUnsubscribe) _firestoreUnsubscribe(); // clean up old listener
    _firestoreUnsubscribe = ref.onSnapshot((snap) => {
      if (!snap.exists || AppState.isSyncing) return;
      const d = snap.data();
      if (d.activePresetId)                                        AppState.activePresetId    = d.activePresetId;
      if (typeof d.weeklyTarget === "number")                      AppState.weeklyTarget      = d.weeklyTarget;
      if (typeof d.sessionsCompleted === "number")                 AppState.sessionsCompleted = d.sessionsCompleted;
      if (Array.isArray(d.history))                                AppState.history           = d.history;
      if (Array.isArray(d.customPresets))                          AppState.customPresets     = d.customPresets;
      if (d.language === "id" || d.language === "en")              AppState.language          = d.language;
      // Apply daily reset check before accepting the cloud checklist.
      if (d.checklist && typeof d.checklist === "object")          AppState.checklist         = d.checklist;
      const wasReset = resetChecklistIfNewDay();
      if (wasReset) CloudSync.save();
      Renderer.renderAll();
    }, (err) => {
      console.warn('[Firestore] listener error:', err);
    });
  },

  stopListener() {
    if (_firestoreUnsubscribe) {
      _firestoreUnsubscribe();
      _firestoreUnsubscribe = null;
    }
  },
};

// ----------------------------------------------------------------
// Persistence helpers — called everywhere state changes
// ----------------------------------------------------------------

/** Saves to Firestore if logged in, otherwise to localStorage. */
function persistAll() {
  if (AppState.currentUser && FIREBASE_ENABLED) {
    CloudSync.save();
  } else {
    Storage.saveAll(AppState);
  }
}

/** Saves a single localStorage key; also triggers a Firestore batch if logged in. */
function persistField(key, value) {
  Storage.save(key, value);
  if (AppState.currentUser && FIREBASE_ENABLED) {
    CloudSync.save();
  }
}
