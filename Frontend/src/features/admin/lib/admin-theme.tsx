import { useEffect, useSyncExternalStore } from "react";

/**
 * Light / dark theme for the admin panel only (UI layer — no data or logic involved).
 * The choice is remembered in localStorage. The `dark` class is put on <html> only while an
 * admin page is open, so dialogs and toasts (rendered outside the page) are themed too,
 * and customer pages always stay light.
 */
export type AdminTheme = "light" | "dark";

export const ADMIN_THEME_KEY = "kcy_admin_theme";

const listeners = new Set<() => void>();

function read(): AdminTheme {
  try {
    return localStorage.getItem(ADMIN_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setAdminTheme(theme: AdminTheme) {
  try {
    localStorage.setItem(ADMIN_THEME_KEY, theme);
  } catch {
    /* storage unavailable — theme still switches for this visit */
  }
  listeners.forEach((l) => l());
}

export function useAdminTheme(): AdminTheme {
  return useSyncExternalStore(subscribe, read, () => "light");
}

/** Adds/removes the `dark` class on <html>: dark only on admin pages with dark chosen. */
export function useApplyAdminTheme(isAdminArea: boolean) {
  const theme = useAdminTheme();
  const dark = isAdminArea && theme === "dark";
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "";
  }, [dark]);
  return dark;
}

/**
 * Runs before the page paints, so a reload of an admin page in dark mode doesn't flash white.
 * Kept in sync with the key and the "/admin224151" prefix above.
 */
export const adminThemeBootScript = `try{if(location.pathname.indexOf("/admin224151")===0&&localStorage.getItem("${ADMIN_THEME_KEY}")==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}`;
