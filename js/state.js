// ================================================================
// APP STATE — Single source of truth
// No dependencies.
// ================================================================

const AppState = {
  activePresetId:    "running",
  activeTab:         "warmup",
  checklist:         {},
  weeklyTarget:      3,
  sessionsCompleted: 0,
  history:           [],
  customPresets:     [],
  language:          "id",
  activeTimers:      {},
  localStorageAvailable: true,
  // Firebase / auth
  currentUser:       null,
  isSyncing:         false,
  // ISO date string "2024-01-15" — for daily auto-reset of checklist
  lastChecklistDate: null,
};
