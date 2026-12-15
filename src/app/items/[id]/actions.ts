"use server";

import { revalidatePath } from "next/cache";
import { getDurationOptions } from "@/lib/auction-config";
import { createClient } from "@/lib/supabase/server";

export type PlaceBidResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function placeBid(
  itemId: string,
  amount: number,
): Promise<PlaceBidResult> {
  if (
    !UUID_PATTERN.test(itemId) ||
    !Number.isInteger(amount) ||
    amount < 1 ||
    amount > 2_000_000_000
  ) {
    return { ok: false, error: "入札金額が正しくありません" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  // 入札の本体はデータベース側の関数。行をロックして、金額や終了判定を確認する
  const { error } = await supabase.rpc("place_bid", {
    p_item_id: itemId,
    p_amount: amount,
  });

  if (error) {
    // P0001 = 関数の中で raise exception したメッセージ(日本語の案内文)
    return {
      ok: false,
      error:
        error.code === "P0001"
          ? error.message
          : "入札に失敗しました。時間をおいて再度お試しください",
    };
  }

  revalidatePath(`/items/${itemId}`);
  revalidatePath("/");
  return { ok: true };
}

export type RelistResult = { ok: true; id: string } | { ok: false; error: string };

// 入札なしで終了した自分の商品を、同じ内容で出品し直す
export async function relistItem(
  itemId: string,
  durationMinutes: number,
): Promise<RelistResult> {
  if (!UUID_PATTERN.test(itemId)) {
    return { ok: false, error: "商品が見つかりません" };
  }
  if (!getDurationOptions().some((option) => option.minutes === durationMinutes)) {
    return { ok: false, error: "開催期間が正しくありません" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  const { data, error } = await supabase.rpc("relist_item", {
    p_item_id: itemId,
    p_minutes: durationMinutes,
  });

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.code === "P0001"
          ? error.message
          : "再出品に失敗しました。時間をおいて再度お試しください",
    };
  }

  revalidatePath("/");
  revalidatePath("/mypage");
  return { ok: true, id: data };
}
