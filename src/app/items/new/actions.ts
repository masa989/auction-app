"use server";

import { revalidatePath } from "next/cache";
import { getDurationOptions } from "@/lib/auction-config";
import { createClient } from "@/lib/supabase/server";

export type CreateItemInput = {
  title: string;
  description: string;
  categoryId: number;
  startPrice: number;
  durationMinutes: number;
  imagePaths: string[];
};

export type CreateItemResult = { error: string } | { id: string };

const MAX_PRICE = 10_000_000;
const MAX_IMAGES = 5;

export async function createItem(
  input: CreateItemInput,
): Promise<CreateItemResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "ログインが必要です" };

  // クライアント側でも確認しているが、サーバー側で必ずもう一度確認する
  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 1 || title.length > 100) {
    return { error: "商品名は1〜100文字で入力してください" };
  }
  if (description.length > 5000) {
    return { error: "商品の説明は5000文字以内で入力してください" };
  }
  if (!Number.isInteger(input.categoryId) || input.categoryId < 1) {
    return { error: "カテゴリを選択してください" };
  }
  if (
    !Number.isInteger(input.startPrice) ||
    input.startPrice < 1 ||
    input.startPrice > MAX_PRICE
  ) {
    return {
      error: `開始価格は1〜${MAX_PRICE.toLocaleString("ja-JP")}円の整数で入力してください`,
    };
  }
  if (
    !getDurationOptions().some(
      (option) => option.minutes === input.durationMinutes,
    )
  ) {
    return { error: "開催期間が正しくありません" };
  }
  if (input.imagePaths.length < 1 || input.imagePaths.length > MAX_IMAGES) {
    return { error: `画像は1〜${MAX_IMAGES}枚で登録してください` };
  }
  // 画像は自分のフォルダ配下のものだけ許可する
  const ownFolder = `${user.id}/`;
  if (
    !input.imagePaths.every(
      (path) => path.startsWith(ownFolder) && !path.includes(".."),
    )
  ) {
    return { error: "画像の情報が正しくありません" };
  }

  const endAt = new Date(Date.now() + input.durationMinutes * 60_000).toISOString();

  const { data: item, error } = await supabase
    .from("items")
    .insert({
      seller_id: user.id,
      category_id: input.categoryId,
      title,
      description,
      start_price: input.startPrice,
      current_price: input.startPrice, // 実際の値はDB側のトリガーで固定される
      end_at: endAt,
    })
    .select("id")
    .single();

  if (error || !item) {
    return { error: "出品に失敗しました。時間をおいて再度お試しください" };
  }

  const { error: imageError } = await supabase.from("item_images").insert(
    input.imagePaths.map((path, position) => ({
      item_id: item.id,
      path,
      position,
    })),
  );

  if (imageError) {
    // 画像の登録に失敗したら、商品も取り消す
    await supabase.from("items").delete().eq("id", item.id);
    return { error: "画像の登録に失敗しました。もう一度お試しください" };
  }

  revalidatePath("/");
  return { id: item.id };
}
