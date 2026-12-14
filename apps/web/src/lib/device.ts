const DEVICE_ID_STORAGE_KEY = "grove.deviceId.v1";

/**
 * Maintains a stable browser device UUID so FocusSession records created in this
 * browser remain bound to a consistent Device row across refreshes.
 * Does NOT store session state or timer values.
 */
export function getOrCreateBrowserDeviceId(): string {
  if (typeof window === "undefined") {
    return "00000000-0000-4000-8000-000000000000";
  }
  const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
    return existing;
  }
  const generated = crypto.randomUUID();
  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  return generated;
}

export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
