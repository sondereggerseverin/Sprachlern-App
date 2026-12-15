/** "10 Min.", "3 Std.", "4 Tage", "2 Mon." for the interval until a card is due again. */
export function formatInterval(from: Date, to: Date): string {
  const minutes = Math.max(1, Math.round((to.getTime() - from.getTime()) / 60_000));
  if (minutes < 60) return `${minutes} Min.`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} Std.`;
  const days = Math.round(hours / 24);
  if (days < 45) return days === 1 ? "1 Tag" : `${days} Tage`;
  return `${Math.round(days / 30)} Mon.`;
}
