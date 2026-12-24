import type { AppRole } from "@cafe/shared-types";

const DEMO_ROLE_KEY = "cozy-pos-demo-role";
const roles: AppRole[] = ["admin", "manager", "cashier"];

export function parseDemoRole(value: string | null | undefined): AppRole | null {
  return roles.includes(value as AppRole) ? (value as AppRole) : null;
}

function readStoredRole() {
  try {
    return parseDemoRole(window.localStorage.getItem(DEMO_ROLE_KEY));
  } catch {
    return null;
  }
}

// Read once per page load: a tab that is signed in to the live store must never
// flip to demo data (or back) because another tab changed the stored value.
let activeRole: AppRole | null = typeof window === "undefined" ? null : readStoredRole();

export function getDemoRole() {
  return activeRole;
}

export function isDemoMode() {
  return activeRole !== null;
}

export function setDemoRole(role: AppRole | null) {
  activeRole = role;

  try {
    if (role) {
      window.localStorage.setItem(DEMO_ROLE_KEY, role);
    } else {
      window.localStorage.removeItem(DEMO_ROLE_KEY);
    }
  } catch {
    // Storage can be blocked; the demo then lasts until the tab reloads.
  }
}

type AsyncApi<T> = { [K in keyof T]: (...args: never[]) => Promise<unknown> };

/**
 * Wraps a live data client so every call is answered by the in-browser demo
 * client while demo mode is on. There is no fallback to the live client: a
 * method the demo does not have fails instead of reaching the real store.
 */
export function withDemoClient<T extends AsyncApi<T>>(live: T, loadDemo: () => Promise<T>): T {
  const wrapped = {} as Record<keyof T, unknown>;

  for (const name of Object.keys(live) as Array<keyof T>) {
    wrapped[name] = async (...args: never[]) => {
      if (!isDemoMode()) {
        return live[name](...args);
      }

      const demo = await loadDemo();
      return demo[name](...args);
    };
  }

  return wrapped as T;
}
