// Saves typed text after a short pause, or at once when the field loses focus.

export const PAUSE_MS = 500;

export function pause<T>(send: (value: T) => void, ms = PAUSE_MS) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { value: T } | null = null;
  const flush = () => {
    clearTimeout(timer);
    if (pending) send(pending.value);
    pending = null;
  };
  return {
    push(value: T) {
      pending = { value };
      clearTimeout(timer);
      timer = setTimeout(flush, ms);
    },
    flush,
  };
}
