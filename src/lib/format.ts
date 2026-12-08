export function formatPrice(value: number) {
  return `${value.toLocaleString("ja-JP")}円`;
}

// 終了までの残り時間を「残り3日」「残り2時間」「残り15分」の形で返す
export function formatRemaining(endAt: string, now: number) {
  const diff = new Date(endAt).getTime() - now;
  if (diff <= 0) return "終了";

  const minutes = Math.floor(diff / 60_000);
  const days = Math.floor(minutes / 1_440);
  if (days >= 1) return `残り${days}日`;

  const hours = Math.floor(minutes / 60);
  if (hours >= 1) return `残り${hours}時間`;

  return `残り${Math.max(minutes, 1)}分`;
}
