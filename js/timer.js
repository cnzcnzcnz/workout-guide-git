// ================================================================
// TIMER MANAGER — Per-exercise countdown timers
// Depends on: state.js (AppState)
// ================================================================

const TimerManager = {
  init(exerciseId, durationSeconds) {
    if (!AppState.activeTimers[exerciseId]) {
      AppState.activeTimers[exerciseId] = {
        remaining:  durationSeconds,
        initial:    durationSeconds,
        isRunning:  false,
        intervalId: null,
      };
    }
  },

  start(exerciseId, onTick, onComplete) {
    const timer = AppState.activeTimers[exerciseId];
    if (!timer || timer.remaining <= 0 || timer.intervalId !== null) return;
    timer.isRunning = true;
    timer.intervalId = setInterval(() => {
      timer.remaining -= 1;
      if (typeof onTick === 'function') onTick(timer.remaining);
      if (timer.remaining <= 0) {
        timer.remaining  = 0;
        timer.isRunning  = false;
        clearInterval(timer.intervalId);
        timer.intervalId = null;
        if (typeof onComplete === 'function') onComplete();
      }
    }, 1000);
  },

  pause(exerciseId) {
    const timer = AppState.activeTimers[exerciseId];
    if (!timer) return;
    if (timer.intervalId !== null) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    timer.isRunning = false;
  },

  reset(exerciseId) {
    const timer = AppState.activeTimers[exerciseId];
    if (!timer) return;
    if (timer.intervalId !== null) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    timer.remaining = timer.initial;
    timer.isRunning = false;
  },

  clearAll() {
    Object.values(AppState.activeTimers).forEach(timer => {
      if (timer && timer.intervalId !== null) {
        clearInterval(timer.intervalId);
        timer.intervalId = null;
        timer.isRunning  = false;
      }
    });
    AppState.activeTimers = {};
  },

  get(exerciseId) {
    return AppState.activeTimers[exerciseId] || null;
  },
};
