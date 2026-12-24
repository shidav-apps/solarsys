export function mockDelay(): Promise<void> {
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
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
