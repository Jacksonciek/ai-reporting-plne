// Small localStorage wrapper for the static demo.
// Every read/write is guarded: private windows or blocked storage simply
// fall back to in-memory defaults, so the demo still renders.

const PREFIX = 'ai-reporting-demo:';

const memory = new Map<string, string>();

const storage = {
  get(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memory.get(key) ?? null;
    }
  },
  set(key: string, value: string) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memory.set(key, value);
    }
  },
  remove(key: string) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    memory.delete(key);
  },
  keys(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      return Object.keys(window.localStorage);
    } catch {
      return Array.from(memory.keys());
    }
  },
};

export const rawStorage = storage;

export function readJson<T>(name: string, fallback: T): T {
  const raw = storage.get(PREFIX + name);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(name: string, value: T) {
  storage.set(PREFIX + name, JSON.stringify(value));
}

/** Clears all demo data (chat rooms, messages, transactions, OCR history). Sessions are kept. */
export function resetDemoData() {
  storage
    .keys()
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => storage.remove(key));
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
