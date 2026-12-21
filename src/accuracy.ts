export function gpsAccuracy(meters: number) {
  if (!Number.isFinite(meters) || meters < 0 || meters > 20) return "Weak";
  if (meters < 5) return "Excellent";
  if (meters <= 10) return "Acceptable";
  return "Approximate";
}
