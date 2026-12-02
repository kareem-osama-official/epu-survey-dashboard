/** تنسيق المتوسط الرقمي برقمين عشريين */
export function formatScore(value: number): string {
  return value.toFixed(2);
}

/** حساب نسبة المشاركة المئوية بأمان */
export function calcParticipationRate(respondents: number, enrolled: number): number {
  if (enrolled <= 0) return 0;
  return Math.min(100, Math.round((respondents / enrolled) * 100));
}

/** تنسيق الوقت الحالي بصيغة HH:MM */
export function formatCurrentTime(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** تنسيق الوقت الحالي بصيغة HH:MM:SS للمزامنة التلقائية */
export function formatSyncTimestamp(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/** تنسيق فارق الاتجاه الزمني مع إشارة */
export function formatDelta(delta: number): string {
  const rounded = Number(delta.toFixed(2));
  if (rounded > 0) return `+${rounded.toFixed(2)}`;
  return rounded.toFixed(2);
}
