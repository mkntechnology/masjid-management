const KEY = 'home-display-settings';

export interface DisplaySettings {
  showRamadan: boolean;
  showEid: boolean;
}

export function getDisplaySettings(): DisplaySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
      return { showRamadan: !!parsed.showRamadan, showEid: !!parsed.showEid };
    }
  } catch {
    // corrupted value: fall through to defaults
  }
  return { showRamadan: false, showEid: false };
}

export function setDisplaySetting(key: keyof DisplaySettings, value: boolean): DisplaySettings {
  const next = { ...getDisplaySettings(), [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: caller keeps in-memory state
  }
  return next;
}
