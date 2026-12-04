// ================================================================
// RENDERER — All DOM rendering
// Depends on: state.js (AppState), i18n.js (t), timer.js (TimerManager),
//             presets.js (PresetManager), cloud-sync.js (FIREBASE_ENABLED)
// ================================================================

// ----------------------------------------------------------------
// YouTube helpers
// ----------------------------------------------------------------
function buildYouTubeSearchUrl(exerciseName) {
  const q = encodeURIComponent(exerciseName + ' exercise tutorial workout');
  return `https://www.youtube.com/results?search_query=${q}`;
}

function openVideoModal(exerciseName) {
  const overlay = document.getElementById('modal-overlay');
  const nameEl  = document.getElementById('modal-exercise-name');
  const linkEl  = document.getElementById('btn-open-video');
  if (!overlay) return;
  if (nameEl) nameEl.textContent = exerciseName;
  if (linkEl) {
    linkEl.href        = buildYouTubeSearchUrl(exerciseName);
    linkEl.textContent = t('btnWatchExercise');
  }
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.getElementById('btn-close-modal')?.focus();
}

function closeVideoModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  const linkEl = document.getElementById('btn-open-video');
  if (linkEl) linkEl.href = '#';
}

// ----------------------------------------------------------------
// Renderer
// ----------------------------------------------------------------
const Renderer = {

  // ---- Exercise card ----
  renderExerciseCard(exercise) {
    const isDone = !!AppState.checklist[exercise.id];
    let targetHtml = '';

    if (exercise.type === 'time') {
      TimerManager.init(exercise.id, exercise.value);
      const timer   = TimerManager.get(exercise.id);
      const rem     = timer ? timer.remaining : exercise.value;
      const running = timer ? timer.isRunning : false;
      const done    = rem <= 0;

      const display = done
        ? `<span class="timer-display done">${t('labelTimerDone')}</span>`
        : `<span class="timer-display" id="timer-display-${exercise.id}">${rem}</span>
           <span class="timer-unit text-secondary"> ${t('labelSeconds')}</span>`;

      const startBtn = running
        ? `<button class="btn-timer btn-pause" data-action="pause" data-exercise-id="${exercise.id}">${t('btnPause')}</button>`
        : `<button class="btn-timer btn-start" data-action="start" data-exercise-id="${exercise.id}">${t('btnStart')}</button>`;

      targetHtml = `
        <div class="timer-control">
          <div>${display}</div>
          <div class="timer-buttons">
            ${startBtn}
            <button class="btn-timer btn-reset" data-action="reset" data-exercise-id="${exercise.id}">${t('btnReset')}</button>
          </div>
        </div>`;
    } else {
      const unit = exercise.unit === 'per side' ? t('labelPerSide') : t('labelReps');
      targetHtml = `
        <div>
          <div class="rep-display">${exercise.value}</div>
          <div class="rep-unit">${unit}</div>
        </div>`;
    }

    return `
      <div class="exercise-card${isDone ? ' done' : ''}" data-exercise-id="${exercise.id}">
        <div class="exercise-card-header">
          <span class="exercise-name">${exercise.name}</span>
          <input type="checkbox" class="exercise-checkbox"
            data-action="toggle-checklist" data-exercise-id="${exercise.id}"
            ${isDone ? 'checked' : ''} aria-label="Tandai ${exercise.name} selesai" />
        </div>
        ${targetHtml}
        <button class="btn-watch"
          data-action="watch-exercise"
          data-exercise-id="${exercise.id}"
          data-exercise-name="${exercise.name}"
        >${t('btnWatchExercise')}</button>
      </div>`;
  },

  renderExerciseCards() {
    const preset = PresetManager.getById(AppState.activePresetId);
    if (!preset) return;
    const exercises = preset.exercises.filter(e => e.category === AppState.activeTab);
    const grid = document.getElementById('exercise-grid');
    if (!grid) return;
    if (exercises.length === 0) {
      grid.innerHTML = '<p class="text-secondary" style="padding:1rem 0;">(Tidak ada gerakan)</p>';
      return;
    }
    grid.innerHTML = exercises.map(ex => this.renderExerciseCard(ex)).join('');
  },

  // ---- Tabs ----
  renderTabs() {
    const nav = document.getElementById('tab-nav');
    if (!nav) return;
    nav.innerHTML = [
      { id: 'warmup',   labelKey: 'tabWarmup' },
      { id: 'strength', labelKey: 'tabStrength' },
    ].map(tab => `
      <button class="tab-btn${AppState.activeTab === tab.id ? ' active' : ''}"
        role="tab" aria-selected="${AppState.activeTab === tab.id}"
        data-action="switch-tab" data-tab="${tab.id}"
      >${t(tab.labelKey)}</button>
    `).join('');
  },

  // ---- Preset selector ----
  renderPresetSelector() {
    const container = document.getElementById('preset-selector');
    if (!container) return;
    const allPresets = PresetManager.getAll();
    const active     = PresetManager.getById(AppState.activePresetId);
    const isCustom   = active && !active.isBuiltIn;
    const opts = allPresets
      .map(p => `<option value="${p.id}"${p.id === AppState.activePresetId ? ' selected' : ''}>${p.name}</option>`)
      .join('');
    const delBtn = isCustom
      ? `<button class="btn-delete-preset" data-action="delete-preset" data-preset-id="${AppState.activePresetId}">${t('btnDeletePreset')}</button>`
      : '';
    container.innerHTML = `
      <select class="preset-select" data-action="change-preset">${opts}</select>
      <button class="btn-add-preset" data-action="add-preset">${t('btnAddPreset')}</button>
      ${delBtn}`;
  },

  // ---- Auth section ----
  renderAuthSection() {
    const section = document.getElementById('auth-section');
    if (!section) return;
    if (!FIREBASE_ENABLED) {
      section.innerHTML = `<span style="font-size:0.72rem;color:var(--text-secondary)">☁ offline</span>`;
      return;
    }
    if (AppState.currentUser) {
      const u          = AppState.currentUser;
      const avatarSrc  = u.photoURL || '';
      const syncLabel  = AppState.isSyncing
        ? `<span class="sync-indicator">⏳ ${t('labelSyncing')}</span>`
        : `<span style="font-size:0.72rem;color:var(--accent-alt)">☁ ${t('labelSynced')}</span>`;
      section.innerHTML = `
        <div class="user-info">
          ${avatarSrc ? `<img src="${avatarSrc}" class="user-avatar" alt="avatar" referrerpolicy="no-referrer"/>` : ''}
          <span>${u.displayName || u.email || ''}</span>
          ${syncLabel}
        </div>
        <button class="btn-auth sign-out" data-action="sign-out">${t('btnSignOut')}</button>`;
    } else {
      section.innerHTML = `
        <button class="btn-auth sign-in" data-action="sign-in">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" />
          ${t('btnSignIn')}
        </button>`;
    }
  },

  // ---- Weekly tracker ----
  renderWeeklyTracker() {
    const tracker = document.getElementById('weekly-tracker');
    if (!tracker) return;
    if (AppState.activeTab !== 'strength') {
      tracker.innerHTML    = '';
      tracker.style.display = 'none';
      return;
    }
    tracker.style.display = '';
    const pct      = AppState.weeklyTarget > 0
      ? Math.min(100, Math.round((AppState.sessionsCompleted / AppState.weeklyTarget) * 100))
      : 0;
    const achieved  = AppState.sessionsCompleted >= AppState.weeklyTarget;
    const syncBadge = (AppState.currentUser && FIREBASE_ENABLED)
      ? `<span class="sync-badge">☁ cloud sync</span>`
      : '';
    tracker.innerHTML = `
      <div class="panel-title">${t('panelWeeklyTarget')} ${syncBadge}</div>
      <div class="target-row">
        <label class="target-label" for="weekly-target-input">${t('labelWeeklyTarget')}</label>
        <input type="number" id="weekly-target-input" class="target-input"
          min="1" max="14" value="${AppState.weeklyTarget}"
          data-action="change-target" aria-label="${t('labelWeeklyTarget')}" />
      </div>
      <div class="progress-label">${t('labelProgress', AppState.sessionsCompleted, AppState.weeklyTarget)}</div>
      <div class="progress-bar-wrap" role="progressbar"
        aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar-fill" style="width:${pct}%;"></div>
      </div>
      <div class="achievement-msg${achieved ? ' visible' : ''}">${t('labelGoalAchieved')}</div>
      <div class="session-buttons">
        <button class="btn-complete-session" data-action="complete-session">${t('btnCompleteSession')}</button>
        <button class="btn-new-week" data-action="new-week">${t('btnNewWeek')}</button>
      </div>`;
  },

  // ---- History panel ----
  renderHistory() {
    const panel = document.getElementById('history-panel');
    if (!panel) return;
    if (AppState.activeTab !== 'strength') {
      panel.innerHTML    = '';
      panel.style.display = 'none';
      return;
    }
    panel.style.display = '';
    const listHtml = AppState.history.length === 0
      ? `<p class="no-history-msg">${t('labelNoHistory')}</p>`
      : `<div class="history-list">` + AppState.history.map(entry => {
          const hit = entry.completed >= entry.target ? ' hit' : '';
          return `
            <div class="history-entry">
              <span class="history-entry-week">${t('labelWeekOf', entry.weekStart)}</span>
              <span class="history-entry-count">
                <span class="${hit ? 'hit' : ''}">${entry.completed}</span> / ${entry.target}
              </span>
            </div>`;
        }).join('') + `</div>`;
    panel.innerHTML = `<div class="panel-title">${t('labelHistory')}</div>${listHtml}`;
  },

  // ---- Language ----
  applyLanguage() {
    document.documentElement.lang = AppState.language;
    const btn = document.getElementById('btn-lang');
    if (btn) btn.textContent = AppState.language === 'id' ? 'EN' : 'ID';
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
  },

  // ---- Custom preset form ----
  renderPresetForm(show = true) {
    const panel = document.getElementById('preset-form-panel');
    if (!panel) return;
    if (!show) { panel.classList.remove('visible'); panel.innerHTML = ''; return; }
    panel.innerHTML = `
      <div class="preset-form-title">${t('btnAddPreset')}</div>
      <div class="form-group">
        <label class="form-label" for="new-preset-name">${t('placeholderPresetName')}</label>
        <input type="text" id="new-preset-name" class="form-input"
          placeholder="${t('placeholderPresetName')}" />
      </div>
      <div class="exercise-row-list" id="exercise-row-list"></div>
      <button class="btn-add-exercise" data-action="add-exercise-row">${t('btnAddExercise')}</button>
      <div class="form-error" id="preset-form-error" role="alert"></div>
      <div class="form-actions">
        <button class="btn-save-preset" data-action="save-preset">${t('btnSavePreset')}</button>
        <button class="btn-cancel-preset" data-action="cancel-preset">${t('btnClose')}</button>
      </div>`;
    panel.classList.add('visible');
    this.addExerciseRow();
  },

  addExerciseRow() {
    const list = document.getElementById('exercise-row-list');
    if (!list) return;
    const idx = list.children.length;
    const row = document.createElement('div');
    row.className = 'exercise-row';
    row.innerHTML = `
      <input type="text" class="ex-name-input" placeholder="${t('labelExerciseName')}" />
      <select class="ex-category-select">
        <option value="warmup">${t('optWarmup')}</option>
        <option value="strength">${t('optStrength')}</option>
      </select>
      <select class="ex-type-select">
        <option value="reps">${t('optReps')}</option>
        <option value="time">${t('optTime')}</option>
      </select>
      <input type="number" class="ex-value-input" min="1" value="10" />
      <button class="btn-remove-row" data-action="remove-exercise-row" aria-label="Hapus">✕</button>`;
    list.appendChild(row);
  },

  // ---- Full render ----
  renderAll() {
    this.renderAuthSection();
    this.renderPresetSelector();
    this.renderTabs();
    this.renderExerciseCards();
    this.renderWeeklyTracker();
    this.renderHistory();
    this.applyLanguage();
  },
};
