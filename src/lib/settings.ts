export interface AppSettings {
  groqApiKey: string;
  githubOwner: string;
  githubRepo: string;
}

const STORAGE_KEY = "nexusops-settings";

const DEFAULTS: AppSettings = {
  groqApiKey: "",
  githubOwner: "withcoral",
  githubRepo: "coral",
};

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
