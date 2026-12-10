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

// 詳細ページ用: 「2日 3時間 15分 8秒」の形で返す(単位は大きい方から、必要なものだけ)
export function formatCountdown(diffMs: number) {
  if (diffMs <= 0) return "終了しました";

  const total = Math.floor(diffMs / 1000);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const seconds = total % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}日`);
  if (days > 0 || hours > 0) parts.push(`${hours}時間`);
  if (days > 0 || hours > 0 || minutes > 0) parts.push(`${minutes}分`);
  parts.push(`${seconds}秒`);
  return parts.join(" ");
}

// 日時を日本時間で「2026/12/9 21:05」の形にする
export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 入札者名の伏せ字(先頭1文字だけ表示)
export function maskName(name: string) {
  const first = Array.from(name)[0] ?? "";
  return `${first}***`;
}
