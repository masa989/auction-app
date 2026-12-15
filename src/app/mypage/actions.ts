"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DeleteItemResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 入札前の自分の商品を削除する(画像のファイルも一緒に消す)
export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  if (!UUID_PATTERN.test(itemId)) {
    return { ok: false, error: "商品が見つかりません" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  const { data: item } = await supabase
    .from("items")
    .select("id, bid_count, item_images(path)")
    .eq("id", itemId)
    .eq("seller_id", user.id)
    .maybeSingle();

  if (!item) return { ok: false, error: "商品が見つかりません" };
  if (item.bid_count > 0) {
    return { ok: false, error: "入札のある商品は削除できません" };
  }

  // 削除できるのは「入札前の自分の商品」だけ(RLSで制限されている)。
  // 直前に入札が入った場合は0件になるので、返ってきた行の数で判定する
  const { data: deleted, error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId)
    .select("id");

  if (error || !deleted?.length) {
    return {
      ok: false,
      error: "削除できませんでした。入札が入った可能性があります",
    };
  }

  // 商品を消せたら、画像のファイルも消す。
  // ただし、再出品した商品と共有している画像は、ほかの商品が使っているので残す
  const paths = item.item_images.map((image) => image.path);
  if (paths.length > 0) {
    const { data: stillUsed } = await supabase
      .from("item_images")
      .select("path")
      .in("path", paths);
    const used = new Set((stillUsed ?? []).map((row) => row.path));
    const removable = paths.filter((path) => !used.has(path));

    if (removable.length > 0) {
      await supabase.storage.from("item-images").remove(removable);
    }
  }

  revalidatePath("/mypage");
  revalidatePath("/");
  return { ok: true };
}

export async function updateDisplayName(formData: FormData) {
  const value = formData.get("display_name");
  const name = typeof value === "string" ? value.trim() : "";

  if (name.length < 1 || name.length > 30) {
    redirect(
      `/mypage?tab=profile&error=${encodeURIComponent("ユーザー名は1〜30文字で入力してください")}`,
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/mypage");

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", user.id);

  if (error) {
    redirect(
      `/mypage?tab=profile&error=${encodeURIComponent("保存できませんでした。もう一度お試しください")}`,
    );
  }

  revalidatePath("/", "layout");
  redirect("/mypage?tab=profile&saved=1");
}
