export function invokeFirebaseCallableWithAbort<T>(
  invoke: (signal: AbortSignal | undefined) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) return invoke(undefined);
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const finish = (action: () => void): void => {
      if (settled) return;
      settled = true;
      signal.removeEventListener('abort', abort);
      action();
    };
    const abort = (): void => finish(() => reject(new DOMException('Aborted', 'AbortError')));
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    try {
      invoke(signal).then(
        (value) => finish(() => resolve(value)),
        (error: unknown) => finish(() => {
          if (signal.aborted && typeof error === 'object' && error !== null &&
              'code' in error && error.code === 'functions/cancelled') {
            reject(new DOMException('Aborted', 'AbortError'));
          } else {
            reject(error);
          }
        }),
      );
    } catch (error) {
      finish(() => reject(error));
    }
  });
}
