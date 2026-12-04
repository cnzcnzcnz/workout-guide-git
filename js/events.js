// ================================================================
// EVENT CONTROLLER — Delegated event handling
// Depends on: state.js (AppState), storage.js (Storage, initStateFromStorage),
//             cloud-sync.js (CloudSync, persistAll, FIREBASE_ENABLED),
//             timer.js (TimerManager), presets.js (PresetManager),
//             renderer.js (Renderer, closeVideoModal), i18n.js (t)
// ================================================================

// ----------------------------------------------------------------
// New week action (used by EventController and exposed for direct calls)
// ----------------------------------------------------------------
function newWeek() {
  const today = new Date().toISOString().split('T')[0];
  AppState.history.unshift({
    weekStart: today,
    target:    AppState.weeklyTarget,
    completed: AppState.sessionsCompleted,
  });
  AppState.history       = AppState.history.slice(0, 52);
  AppState.sessionsCompleted = 0;
  AppState.checklist         = {};
  persistAll();
  Renderer.renderAll();
}

// ----------------------------------------------------------------
// EventController
// ----------------------------------------------------------------
const EventController = {
  init() {
    const grid = document.getElementById('exercise-grid');
    if (grid) {
      grid.addEventListener('click',  e => this.handleGridClick(e));
      grid.addEventListener('change', e => this.handleGridChange(e));
    }
    document.addEventListener('click',  e => this.handleDocClick(e));
    document.addEventListener('change', e => this.handleDocChange(e));

    document.getElementById('modal-overlay')?.addEventListener('click', e => {
      if (e.target === document.getElementById('modal-overlay')) closeVideoModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeVideoModal(); });
  },

  handleGridClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action     = btn.dataset.action;
    const exerciseId = btn.dataset.exerciseId;
    if      (action === 'start')          this.onTimerStart(exerciseId);
    else if (action === 'pause')          this.onTimerPause(exerciseId);
    else if (action === 'reset')          this.onTimerReset(exerciseId);
    else if (action === 'watch-exercise') this.onWatchExercise(btn.dataset.exerciseName);
  },

  handleGridChange(e) {
    const el = e.target;
    if (el.dataset.action === 'toggle-checklist')
      this.onChecklistToggle(el.dataset.exerciseId, el.checked);
  },

  handleDocClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    switch (btn.dataset.action) {
      case 'switch-tab':          this.onTabChange(btn.dataset.tab);        break;
      case 'add-preset':          this.onAddPreset();                        break;
      case 'delete-preset':       this.onDeletePreset(btn.dataset.presetId); break;
      case 'complete-session':    this.onCompleteSession();                  break;
      case 'new-week':            newWeek();                                 break;
      case 'close-modal':         closeVideoModal();                         break;
      case 'lang-toggle':         this.onLanguageToggle();                   break;
      case 'add-exercise-row':    Renderer.addExerciseRow();                 break;
      case 'remove-exercise-row': btn.closest('.exercise-row')?.remove();   break;
      case 'save-preset':         this.onSavePreset();                       break;
      case 'cancel-preset':       Renderer.renderPresetForm(false);          break;
      case 'sign-in':             this.onSignIn();                           break;
      case 'sign-out':            this.onSignOut();                          break;
    }
  },

  handleDocChange(e) {
    const el = e.target;
    if (el.dataset.action === 'change-preset') this.onPresetChange(el.value);
    if (el.dataset.action === 'change-target') this.onTargetChange(el.value);
  },

  // ---- Timer ----
  onTimerStart(id) {
    TimerManager.start(
      id,
      rem => { const d = document.getElementById(`timer-display-${id}`); if (d) d.textContent = rem; },
      ()  => Renderer.renderExerciseCards()
    );
    Renderer.renderExerciseCards();
  },
  onTimerPause(id) { TimerManager.pause(id); Renderer.renderExerciseCards(); },
  onTimerReset(id) { TimerManager.reset(id); Renderer.renderExerciseCards(); },

  // ---- Watch exercise ----
  onWatchExercise(exerciseName) {
    window.open(buildYouTubeSearchUrl(exerciseName), '_blank');
  },

  // ---- Checklist ----
  onChecklistToggle(id, checked) {
    AppState.checklist[id] = checked;
    Storage.save(Storage.KEYS.CHECKLIST, AppState.checklist);
    if (AppState.currentUser && FIREBASE_ENABLED) CloudSync.save();
    document.querySelector(`.exercise-card[data-exercise-id="${id}"]`)
            ?.classList.toggle('done', checked);
  },

  // ---- Tab ----
  onTabChange(tab) {
    if (AppState.activeTab === tab) return;
    TimerManager.clearAll();
    AppState.activeTab = tab;
    Storage.save(Storage.KEYS.ACTIVE_TAB, tab);
    Renderer.renderTabs();
    Renderer.renderExerciseCards();
    Renderer.renderWeeklyTracker();
    Renderer.renderHistory();
  },

  // ---- Preset ----
  onPresetChange(id) {
    if (AppState.activePresetId === id) return;
    TimerManager.clearAll();
    AppState.activePresetId = id;
    AppState.checklist      = {};
    persistAll();
    Renderer.renderAll();
  },

  onCompleteSession() {
    AppState.sessionsCompleted += 1;
    Storage.save(Storage.KEYS.SESSIONS_COMPLETED, AppState.sessionsCompleted);
    if (AppState.currentUser && FIREBASE_ENABLED) CloudSync.save();
    Renderer.renderWeeklyTracker();
  },

  onTargetChange(val) {
    const n = parseInt(val, 10);
    if (isNaN(n) || n < 1 || n > 14) return;
    AppState.weeklyTarget = n;
    Storage.save(Storage.KEYS.WEEKLY_TARGET, n);
    if (AppState.currentUser && FIREBASE_ENABLED) CloudSync.save();
    Renderer.renderWeeklyTracker();
  },

  onLanguageToggle() {
    AppState.language = AppState.language === 'id' ? 'en' : 'id';
    Storage.save(Storage.KEYS.LANGUAGE, AppState.language);
    if (AppState.currentUser && FIREBASE_ENABLED) CloudSync.save();
    Renderer.renderAll();
  },

  onAddPreset() { Renderer.renderPresetForm(true); },

  onSavePreset() {
    const nameInput = document.getElementById('new-preset-name');
    const errorEl   = document.getElementById('preset-form-error');
    const rows      = document.querySelectorAll('#exercise-row-list .exercise-row');
    const name      = nameInput?.value || '';
    const exercises = Array.from(rows).map((row, idx) => ({
      id:       `custom-${Date.now().toString(36)}-${idx}`,
      name:     row.querySelector('.ex-name-input')?.value?.trim() || `Exercise ${idx + 1}`,
      category: row.querySelector('.ex-category-select')?.value || 'warmup',
      type:     row.querySelector('.ex-type-select')?.value     || 'reps',
      value:    parseInt(row.querySelector('.ex-value-input')?.value, 10) || 10,
      unit:     row.querySelector('.ex-type-select')?.value === 'time' ? 'seconds' : 'reps',
    }));
    const result = PresetManager.add(name, exercises);
    if (!result.success) { if (errorEl) errorEl.textContent = result.error; return; }
    AppState.activePresetId = result.preset.id;
    AppState.checklist      = {};
    Renderer.renderPresetForm(false);
    Renderer.renderAll();
  },

  onDeletePreset(id) {
    if (!confirm(t('confirmDeletePreset'))) return;
    const r = PresetManager.delete(id);
    if (!r.success) { alert(r.error); return; }
    Renderer.renderAll();
  },

  // ---- Firebase Auth ----
  async onSignIn() {
    if (!FIREBASE_ENABLED) { alert(t('labelFirebaseNotConfigured')); return; }
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      await _auth.signInWithPopup(provider);
    } catch(e) {
      console.error('[Auth] sign-in failed:', e);
      if (e.code !== 'auth/popup-closed-by-user') alert('Sign-in failed: ' + (e.message || e));
    }
  },

  async onSignOut() {
    if (!FIREBASE_ENABLED) return;
    try {
      CloudSync.stopListener();
      await _auth.signOut();
    } catch(e) {
      console.error('[Auth] sign-out failed:', e);
    }
  },
};
