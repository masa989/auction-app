// 商品一覧の検索条件(URLのクエリ)を、安全に読み取る・組み立てるための関数

export const PAGE_SIZE = 20;
const MAX_PRICE = 10_000_000;

export const SORT_OPTIONS = [
  { value: "new", label: "新着順" },
  { value: "ending", label: "終了が近い順" },
  { value: "price_asc", label: "価格が安い順" },
  { value: "price_desc", label: "価格が高い順" },
  { value: "bids", label: "入札が多い順" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export type ListStatus = "active" | "ended";

export type ItemSearch = {
  q: string;
  status: ListStatus;
  category: number | null;
  sort: SortKey;
  min: number | null;
  max: number | null;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function pick(raw: RawParams, key: string) {
  const value = raw[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// 数字だけの文字列を、範囲内の整数として読み取る(それ以外は null)
function toInt(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= min && n <= max ? n : null;
}

export function parseItemSearch(raw: RawParams): ItemSearch {
  const sort =
    SORT_OPTIONS.find((option) => option.value === pick(raw, "sort"))?.value ??
    "new";

  return {
    q: pick(raw, "q").trim().slice(0, 100),
    status: pick(raw, "status") === "ended" ? "ended" : "active",
    category: toInt(pick(raw, "category"), 1, 32767),
    sort,
    min: toInt(pick(raw, "min"), 0, MAX_PRICE),
    max: toInt(pick(raw, "max"), 0, MAX_PRICE),
    page: toInt(pick(raw, "page"), 1, 1000) ?? 1,
  };
}

// キーワードを空白で分けて、検索に使う単語にする(最大5語)
// 検索式を壊す記号(% _ * \ " , ( ))は取り除く
export function keywordsOf(q: string) {
  return q
    .replace(/[%_*\\",()]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((word) => word.slice(0, 30));
}

// 検索条件から、一覧ページのURLを作る(初期値と同じ項目は省く)
export function itemsHref(
  search: ItemSearch,
  overrides: Partial<ItemSearch> = {},
) {
  const s = { ...search, ...overrides };
  const params = new URLSearchParams();

  if (s.q) params.set("q", s.q);
  if (s.status !== "active") params.set("status", s.status);
  if (s.category !== null) params.set("category", String(s.category));
  if (s.min !== null) params.set("min", String(s.min));
  if (s.max !== null) params.set("max", String(s.max));
  if (s.sort !== "new") params.set("sort", s.sort);
  if (s.page > 1) params.set("page", String(s.page));

  const query = params.toString();
  return query ? `/items?${query}` : "/items";
}
