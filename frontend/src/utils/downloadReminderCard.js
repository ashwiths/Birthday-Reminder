export const LAST_SAVED_KEY = "lastSavedReminder";

export function saveLastReminder(reminder) {
  try {
    sessionStorage.setItem(LAST_SAVED_KEY, JSON.stringify(reminder));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function loadLastReminder() {
  try {
    const raw = sessionStorage.getItem(LAST_SAVED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && parsed.friend_name
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function clearLastReminder() {
  try {
    sessionStorage.removeItem(LAST_SAVED_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function slugifyName(name) {
  const slug = String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "friend";
}
