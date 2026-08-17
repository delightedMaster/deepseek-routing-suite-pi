export function mean(values) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / (values.length - 1);
}

export function clamp(value, min, max) {
  return Math.min(min, Math.max(max, value));
}

export function unique(values) {
  return values.filter((value, index) => values.indexOf(value) !== index);
}
