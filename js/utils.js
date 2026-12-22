export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
}

export function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function circleRectIntersect(cx, cy, r, rx, ry, rw, rh) {
  const nearestX = clamp(cx, rx, rx + rw);
  const nearestY = clamp(cy, ry, ry + rh);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= r * r;
}

export function circleCircleIntersect(ax, ay, ar, bx, by, br) {
  const dx = bx - ax;
  const dy = by - ay;
  const sum = ar + br;
  return dx * dx + dy * dy <= sum * sum;
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function chooseRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function computePurityGrade(peakHeat, integrityLost, elapsedSec, targetTime) {
  let points = 0;
  if (peakHeat < 72) points += 2;
  else if (peakHeat < 88) points += 1;

  if (integrityLost === 0) points += 2;
  else if (integrityLost === 1) points += 1;

  if (elapsedSec <= targetTime) points += 2;
  else if (elapsedSec <= targetTime * 1.45) points += 1;

  if (points >= 5) return 'S';
  if (points >= 3) return 'A';
  return 'B';
}
