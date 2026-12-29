export function mockDelay(signal?: AbortSignal): Promise<void> {
  const min = 50;
  const max = 700;
  const peak = 200;
  const random = Math.random();
  const peakProbability = (peak - min) / (max - min);
  // Inverse CDF of a triangular distribution with a 200 ms peak.
  const milliseconds = Math.round(
    random < peakProbability
      ? min + Math.sqrt(random * (max - min) * (peak - min))
      : max - Math.sqrt((1 - random) * (max - min) * (max - peak)),
  );
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, milliseconds);
    function abort(): void {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      reject(new DOMException('The operation was aborted', 'AbortError'));
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}
