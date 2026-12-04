// ================================================================
// APP — Entry point
// Depends on: all other modules
// ================================================================

// FIREBASE_ENABLED is declared in cloud-sync.js (earlier in load order).
// We assign the result of initFirebase() here so app.js remains the entry point.
FIREBASE_ENABLED = initFirebase();

function initApp() {
  initStateFromStorage();

  // Show banners for degraded modes
  if (!AppState.localStorageAvailable) {
    const b = document.getElementById('banner-warning');
    if (b) { b.textContent = t('errLocalStorage'); b.classList.add('visible'); }
  }
  if (!FIREBASE_ENABLED) {
    const b = document.getElementById('banner-info');
    if (b) { b.textContent = t('labelFirebaseNotConfigured'); b.classList.add('visible'); }
  }

  // Guard against a stale activePresetId that no longer exists
  if (!PresetManager.getById(AppState.activePresetId))
    AppState.activePresetId = BUILT_IN_PRESETS[0].id;

  // Pre-initialise timers for the active preset
  const preset = PresetManager.getById(AppState.activePresetId);
  if (preset) {
    preset.exercises
      .filter(ex => ex.type === 'time')
      .forEach(ex => TimerManager.init(ex.id, ex.value));
  }

  Renderer.renderAll();
  EventController.init();

  if (FIREBASE_ENABLED) {
    _auth.onAuthStateChanged(async (user) => {
      AppState.currentUser = user;
      if (user) {
        await CloudSync.load();
        if (!PresetManager.getById(AppState.activePresetId))
          AppState.activePresetId = BUILT_IN_PRESETS[0].id;
        const p2 = PresetManager.getById(AppState.activePresetId);
        if (p2) {
          p2.exercises
            .filter(ex => ex.type === 'time')
            .forEach(ex => TimerManager.init(ex.id, ex.value));
        }
        CloudSync.startListener();
      } else {
        CloudSync.stopListener();
        initStateFromStorage();
        if (!PresetManager.getById(AppState.activePresetId))
          AppState.activePresetId = BUILT_IN_PRESETS[0].id;
      }
      Renderer.renderAll();
    });
  }

  console.log('[Workout Tracker] App initialized. Firebase:', FIREBASE_ENABLED);
}

document.addEventListener('DOMContentLoaded', initApp);
