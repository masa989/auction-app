"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type UpdateItemInput = {
  title: string;
  description: string;
  categoryId: number;
};

export type UpdateItemResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateItem(
  itemId: string,
  input: UpdateItemInput,
): Promise<UpdateItemResult> {
  if (!UUID_PATTERN.test(itemId)) {
    return { ok: false, error: "商品が見つかりません" };
  }

  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 1 || title.length > 100) {
    return { ok: false, error: "商品名は1〜100文字で入力してください" };
  }
  if (description.length > 5000) {
    return { ok: false, error: "商品の説明は5000文字以内で入力してください" };
  }
  if (!Number.isInteger(input.categoryId) || input.categoryId < 1) {
    return { ok: false, error: "カテゴリを選択してください" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  // 更新できるのは「自分の商品・入札前・開催中」だけ(RLSで制限されている)。
  // 条件に合わないと0件の更新になるので、返ってきた行の数で判定する
  const { data, error } = await supabase
    .from("items")
    .update({ title, description, category_id: input.categoryId })
    .eq("id", itemId)
    .select("id");

  if (error || !data?.length) {
    return {
      ok: false,
      error: "更新できませんでした。入札が入った商品や、終了した商品は編集できません",
    };
  }

  revalidatePath(`/items/${itemId}`);
  revalidatePath("/");
  revalidatePath("/mypage");
  return { ok: true };
}
