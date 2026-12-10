// 商品カード(一覧表示)に必要な列。Supabase の select にそのまま渡す
export const ITEM_CARD_SELECT =
  "id, title, current_price, bid_count, end_at, status, item_images(path, position)";

type ItemCardRow = {
  id: string;
  title: string;
  current_price: number;
  bid_count: number;
  end_at: string;
  status: string;
  item_images: { path: string; position: number }[];
};

export type ItemCardData = {
  id: string;
  title: string;
  current_price: number;
  bid_count: number;
  end_at: string;
  status: string;
  imageUrl: string | null;
};

// Storage の公開バケット(item-images)の画像URL
export function getItemImageUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/item-images/${path}`;
}

export function toItemCardData(row: ItemCardRow): ItemCardData {
  const first = [...row.item_images].sort((a, b) => a.position - b.position)[0];

  return {
    id: row.id,
    title: row.title,
    current_price: row.current_price,
    bid_count: row.bid_count,
    end_at: row.end_at,
    status: row.status,
    imageUrl: first ? getItemImageUrl(first.path) : null,
  };
}
