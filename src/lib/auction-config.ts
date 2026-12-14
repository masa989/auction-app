// 出品フォームで選べる開催期間(単位: 分)

export type DurationOption = { minutes: number; label: string };

const REGULAR: DurationOption[] = [
  { minutes: 1_440, label: "1日" },
  { minutes: 4_320, label: "3日" },
  { minutes: 7_200, label: "5日" },
  { minutes: 10_080, label: "7日" },
];

const TEST: DurationOption = { minutes: 5, label: "5分(テスト用)" };

// 環境変数 NEXT_PUBLIC_ENABLE_TEST_DURATION=true のときだけ、5分のテスト用を追加する。
// 本番(Production)には設定しない。フォームの表示と、サーバー側の確認の両方で使う
export function getDurationOptions(): DurationOption[] {
  return process.env.NEXT_PUBLIC_ENABLE_TEST_DURATION === "true"
    ? [TEST, ...REGULAR]
    : REGULAR;
}
