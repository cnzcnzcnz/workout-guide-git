// ================================================================
// I18N — Translation dictionary + t() helper
// Depends on: state.js (AppState)
// ================================================================

const TRANSLATIONS = {
  id: {
    appTitle:"Workout Tracker", tabWarmup:"Pemanasan", tabStrength:"Kekuatan",
    btnWatchExercise:"Lihat Gerakan", btnHideVideo:"Sembunyikan",
    btnCompleteSession:"Selesai Sesi", btnNewWeek:"Mulai Minggu Baru",
    btnAddPreset:"Tambah Preset", labelWeeklyTarget:"Target sesi per minggu",
    labelProgress:"Selesai {0} dari {1} sesi minggu ini",
    labelGoalAchieved:"🎉 Target minggu ini tercapai!",
    labelReps:"repetisi", labelPerSide:"per sisi", labelSeconds:"detik",
    btnStart:"Mulai", btnPause:"Jeda", btnReset:"Reset",
    labelTimerDone:"Selesai!", modalTitle:"Panduan Gerakan", btnClose:"Tutup",
    labelHistory:"Riwayat Mingguan", labelNoHistory:"Belum ada riwayat.",
    labelWeekOf:"Minggu {0}", labelSessionOf:"{0} dari {1} sesi",
    errPresetNameEmpty:"Nama preset tidak boleh kosong.",
    errPresetNoExercises:"Preset harus memiliki minimal satu gerakan.",
    errLocalStorage:"Penyimpanan lokal tidak tersedia. Data tidak akan disimpan.",
    placeholderPresetName:"Nama preset baru...",
    labelExerciseName:"Nama Gerakan", labelCategory:"Kategori",
    labelType:"Jenis", labelValue:"Target",
    optWarmup:"Pemanasan", optStrength:"Kekuatan",
    optReps:"Repetisi", optTime:"Waktu (detik)",
    btnAddExercise:"Tambah Gerakan", btnSavePreset:"Simpan Preset",
    btnDeletePreset:"Hapus Preset",
    confirmDeletePreset:"Yakin ingin menghapus preset ini?",
    panelWeeklyTarget:"Target Mingguan",
    btnSignIn:"Masuk dengan Google", btnSignOut:"Keluar",
    labelSignedInAs:"Masuk sebagai", labelSyncing:"Menyinkronkan...",
    labelSynced:"Tersimpan di cloud ☁", labelOfflineMode:"Mode offline (localStorage)",
    labelFirebaseNotConfigured:"Firebase belum dikonfigurasi. Data disimpan lokal.",
  },
  en: {
    appTitle:"Workout Tracker", tabWarmup:"Warm-Up", tabStrength:"Strength",
    btnWatchExercise:"Watch Exercise", btnHideVideo:"Hide",
    btnCompleteSession:"Complete Session", btnNewWeek:"New Week",
    btnAddPreset:"Add Preset", labelWeeklyTarget:"Sessions per week target",
    labelProgress:"Completed {0} of {1} sessions this week",
    labelGoalAchieved:"🎉 Weekly goal achieved!",
    labelReps:"reps", labelPerSide:"per side", labelSeconds:"seconds",
    btnStart:"Start", btnPause:"Pause", btnReset:"Reset",
    labelTimerDone:"Done!", modalTitle:"Exercise Guide", btnClose:"Close",
    labelHistory:"Weekly History", labelNoHistory:"No history yet.",
    labelWeekOf:"Week of {0}", labelSessionOf:"{0} of {1} sessions",
    errPresetNameEmpty:"Preset name cannot be empty.",
    errPresetNoExercises:"Preset must have at least one exercise.",
    errLocalStorage:"Local storage unavailable. Data will not be saved.",
    placeholderPresetName:"New preset name...",
    labelExerciseName:"Exercise Name", labelCategory:"Category",
    labelType:"Type", labelValue:"Target",
    optWarmup:"Warm-Up", optStrength:"Strength",
    optReps:"Reps", optTime:"Time (seconds)",
    btnAddExercise:"Add Exercise", btnSavePreset:"Save Preset",
    btnDeletePreset:"Delete Preset",
    confirmDeletePreset:"Are you sure you want to delete this preset?",
    panelWeeklyTarget:"Weekly Target",
    btnSignIn:"Sign in with Google", btnSignOut:"Sign Out",
    labelSignedInAs:"Signed in as", labelSyncing:"Syncing...",
    labelSynced:"Saved to cloud ☁", labelOfflineMode:"Offline mode (localStorage)",
    labelFirebaseNotConfigured:"Firebase not configured. Data saved locally.",
  }
};

/**
 * Returns the translated string for key, interpolating {0}, {1}, ... with params.
 * Falls back to 'id' locale, then to the key itself.
 */
function t(key, ...params) {
  const lang = (typeof AppState !== 'undefined') ? AppState.language : 'id';
  let str = (TRANSLATIONS[lang] && TRANSLATIONS[lang][key])
         || (TRANSLATIONS['id']  && TRANSLATIONS['id'][key])
         || key;
  params.forEach((p, i) => { str = str.replace(`{${i}}`, String(p)); });
  return str;
}
