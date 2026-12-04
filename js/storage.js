// ================================================================
// STORAGE — localStorage read / write
// Depends on: state.js (AppState)
// ================================================================

const Storage = {
  KEYS: {
    ACTIVE_PRESET:      "wt_activePreset",
    ACTIVE_TAB:         "wt_activeTab",
    CHECKLIST:          "wt_checklist",
    WEEKLY_TARGET:      "wt_weeklyTarget",
    SESSIONS_COMPLETED: "wt_sessionsCompleted",
    HISTORY:            "wt_history",
    CUSTOM_PRESETS:     "wt_customPresets",
    LANGUAGE:           "wt_language",
    LAST_CHECKLIST_DATE:"wt_lastChecklistDate",
  },

  isAvailable() {
    try {
      const k = "__wt__";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      return true;
    } catch(e) {
      return false;
    }
  },

  save(key, value) {
    if (!AppState.localStorageAvailable) return;
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch(e) { console.warn('[LS] save fail', key, e); }
  },

  load(key, def) {
    if (!AppState.localStorageAvailable) return def;
    try {
      const r = localStorage.getItem(key);
      return r === null ? def : JSON.parse(r);
    } catch(e) {
      return def;
    }
  },

  saveAll(state) {
    this.save(this.KEYS.ACTIVE_PRESET,      state.activePresetId);
    this.save(this.KEYS.ACTIVE_TAB,         state.activeTab);
    this.save(this.KEYS.CHECKLIST,          state.checklist);
    this.save(this.KEYS.WEEKLY_TARGET,      state.weeklyTarget);
    this.save(this.KEYS.SESSIONS_COMPLETED, state.sessionsCompleted);
    this.save(this.KEYS.HISTORY,            state.history);
    this.save(this.KEYS.CUSTOM_PRESETS,     state.customPresets);
    this.save(this.KEYS.LANGUAGE,           state.language);
  },

  loadAll() {
    return {
      activePresetId:    this.load(this.KEYS.ACTIVE_PRESET,      AppState.activePresetId),
      activeTab:         this.load(this.KEYS.ACTIVE_TAB,          AppState.activeTab),
      checklist:         this.load(this.KEYS.CHECKLIST,           AppState.checklist),
      weeklyTarget:      this.load(this.KEYS.WEEKLY_TARGET,       AppState.weeklyTarget),
      sessionsCompleted: this.load(this.KEYS.SESSIONS_COMPLETED,  AppState.sessionsCompleted),
      history:           this.load(this.KEYS.HISTORY,             AppState.history),
      customPresets:     this.load(this.KEYS.CUSTOM_PRESETS,      AppState.customPresets),
      language:          this.load(this.KEYS.LANGUAGE,            AppState.language),
    };
  },
};

/**
 * Checks whether the calendar day has changed since the checklist was last
 * saved. If it has, clears AppState.checklist and persists the empty object.
 *
 * Call this:
 *   - in initStateFromStorage() (localStorage path)
 *   - after CloudSync.load() (Firestore path)
 *   - after onSnapshot fires (real-time listener path)
 *
 * Returns true if the checklist was reset.
 */
function resetChecklistIfNewDay() {
  const today    = new Date().toISOString().split('T')[0];
  const lastDate = Storage.load(Storage.KEYS.LAST_CHECKLIST_DATE, null);
  if (lastDate && lastDate !== today) {
    AppState.checklist = {};
    Storage.save(Storage.KEYS.CHECKLIST, {});
    AppState.lastChecklistDate = today;
    Storage.save(Storage.KEYS.LAST_CHECKLIST_DATE, today);
    return true;
  }
  // First ever load (lastDate is null) — record today, no reset needed.
  AppState.lastChecklistDate = today;
  Storage.save(Storage.KEYS.LAST_CHECKLIST_DATE, today);
  return false;
}

function initStateFromStorage() {
  AppState.localStorageAvailable = Storage.isAvailable();
  if (!AppState.localStorageAvailable) return;

  const s = Storage.loadAll();
  if (s.activePresetId)                                          AppState.activePresetId    = s.activePresetId;
  if (s.activeTab === "warmup" || s.activeTab === "strength")    AppState.activeTab         = s.activeTab;
  if (typeof s.weeklyTarget === "number" && s.weeklyTarget >= 1) AppState.weeklyTarget      = s.weeklyTarget;
  if (typeof s.sessionsCompleted === "number" && s.sessionsCompleted >= 0) AppState.sessionsCompleted = s.sessionsCompleted;
  if (Array.isArray(s.history))                                  AppState.history           = s.history;
  if (Array.isArray(s.customPresets))                            AppState.customPresets     = s.customPresets;
  if (s.language === "id" || s.language === "en")                AppState.language          = s.language;

  // Load checklist first, then immediately check the date.
  // If the day changed, resetChecklistIfNewDay() discards what we just loaded.
  if (s.checklist && typeof s.checklist === "object") AppState.checklist = s.checklist;
  resetChecklistIfNewDay();
}
