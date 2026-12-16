const DATA_SAVER_KEY = "suraksha-data-saver";

export function readDataSaverPreference() {
  try {
    return window.localStorage.getItem(DATA_SAVER_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveDataSaverPreference(enabled: boolean) {
  try {
    window.localStorage.setItem(DATA_SAVER_KEY, String(enabled));
  } catch {
    // The current page can still honor the setting for this visit.
  }
}
