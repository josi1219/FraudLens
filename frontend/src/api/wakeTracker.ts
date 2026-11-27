import { useSyncExternalStore } from 'react';
import { SERVER_WAKE_DELAY_MS } from '../lib/constants';

let inFlightCount = 0;
let hasServerResponded = false;
let isWaking = false;
let wakeTimerId: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function clearWakeTimer(): void {
  if (wakeTimerId !== null) {
    clearTimeout(wakeTimerId);
    wakeTimerId = null;
  }
}

function setWaking(next: boolean): void {
  if (isWaking !== next) {
    isWaking = next;
    notify();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): boolean {
  return isWaking;
}

export function useServerWaking(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function resetWakeTracker(): void {
  clearWakeTimer();
  inFlightCount = 0;
  hasServerResponded = false;
  setWaking(false);
}

function resolveRequestInput(input: RequestInfo | URL): RequestInfo | URL {
  if (
    typeof input === 'string' &&
    input.startsWith('/') &&
    import.meta.env.MODE === 'test' &&
    typeof window !== 'undefined'
  ) {
    return `${window.location.origin}${input}`;
  }
  return input;
}

export async function trackedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  inFlightCount += 1;

  if (!hasServerResponded && wakeTimerId === null) {
    wakeTimerId = setTimeout(() => {
      wakeTimerId = null;
      if (!hasServerResponded && inFlightCount > 0) {
        setWaking(true);
      }
    }, SERVER_WAKE_DELAY_MS);
  }

  try {
    const response = await fetch(resolveRequestInput(input), init);
    hasServerResponded = true;
    clearWakeTimer();
    setWaking(false);
    return response;
  } finally {
    inFlightCount = Math.max(0, inFlightCount - 1);
    if (inFlightCount === 0) {
      clearWakeTimer();
      setWaking(false);
    }
  }
}
