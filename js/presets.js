// ================================================================
// PRESET MANAGER — CRUD for workout presets
// Depends on: state.js (AppState), i18n.js (t), data/presets.js (BUILT_IN_PRESETS),
//             cloud-sync.js (persistAll)
// ================================================================

const PresetManager = {
  getAll() {
    return [...BUILT_IN_PRESETS, ...AppState.customPresets];
  },

  getById(id) {
    return this.getAll().find(p => p.id === id);
  },

  validate(name, exercises) {
    if (!name || !name.trim()) return { valid: false, error: t('errPresetNameEmpty') };
    if (!Array.isArray(exercises) || exercises.length === 0) return { valid: false, error: t('errPresetNoExercises') };
    return { valid: true, error: null };
  },

  generateId(name) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${slug}-${Date.now().toString(36)}`;
  },

  add(name, exercises) {
    const v = this.validate(name, exercises);
    if (!v.valid) return { success: false, error: v.error, preset: null };
    const preset = { id: this.generateId(name), name: name.trim(), isBuiltIn: false, exercises };
    AppState.customPresets.push(preset);
    persistAll();
    return { success: true, error: null, preset };
  },

  delete(id) {
    const p = this.getById(id);
    if (!p) return { success: false, error: 'Preset not found.' };
    if (p.isBuiltIn) return { success: false, error: 'Built-in presets cannot be deleted.' };
    AppState.customPresets = AppState.customPresets.filter(x => x.id !== id);
    if (AppState.activePresetId === id) AppState.activePresetId = BUILT_IN_PRESETS[0].id;
    persistAll();
    return { success: true, error: null };
  },
};
