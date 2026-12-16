export const GUEST_NAME_KEY = "heydj_guest_name";

export function readGuestName() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(GUEST_NAME_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function saveGuestName(name) {
  sessionStorage.setItem(GUEST_NAME_KEY, name.trim());
}
