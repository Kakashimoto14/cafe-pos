import { businessDateKey } from "@/lib/business-time";
import { createDemoState, type DemoState } from "@/services/demo/demo-seed";

const STORAGE_KEY = "cozy-pos-demo-state-v1";
let memory: DemoState | null = null;

/** Latest demo state. Read from storage each time so a receipt opened in a new tab sees the order. */
export function readDemoState(): DemoState {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      memory = JSON.parse(stored) as DemoState;
    }
  } catch {
    // Blocked or corrupt storage falls through to memory or a fresh seed.
  }

  // A new business day gets fresh sample history, so "today" is never empty.
  if (!memory || memory.seededOn !== businessDateKey(new Date())) {
    writeDemoState(createDemoState());
  }

  return memory!;
}

export function writeDemoState(state: DemoState) {
  memory = state;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Memory still holds the demo for this tab.
    }
  }
}

export function resetDemoState() {
  writeDemoState(createDemoState());
}
