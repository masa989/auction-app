"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// 取引ページに戻る(エラーがあれば、メッセージを付ける)
function back(id: string, message?: string): never {
  const query = message ? `?error=${encodeURIComponent(message)}` : "";
  redirect(`/transactions/${id}${query}`);
}

function transactionId(formData: FormData) {
  const id = text(formData, "transaction_id");
  if (!UUID_PATTERN.test(id)) redirect("/mypage?tab=trades");
  return id;
}

function refresh(id: string) {
  revalidatePath(`/transactions/${id}`);
  revalidatePath("/", "layout"); // ヘッダーの未読件数
}

// 落札者: 配送先を入力する(発送前なら、何度でも更新できる)
export async function submitAddress(formData: FormData) {
  const id = transactionId(formData);
  const name = text(formData, "name");
  const postalCode = text(formData, "postal_code");
  const address = text(formData, "address");
  const phone = text(formData, "phone");

  if (!name || !postalCode || !address) {
    back(id, "お名前、郵便番号、住所を入力してください");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_shipping_address", {
    p_transaction_id: id,
    p_name: name,
    p_postal_code: postalCode,
    p_address: address,
    p_phone: phone,
  });

  if (error) {
    back(
      id,
      error.code === "P0001" ? error.message : "配送先を保存できませんでした。もう一度お試しください",
    );
  }

  refresh(id);
  back(id);
}

// 出品者: 発送したことを連絡する
export async function markShipped(formData: FormData) {
  const id = transactionId(formData);
  const carrier = text(formData, "carrier");
  const trackingNumber = text(formData, "tracking_number");

  if (!carrier) back(id, "配送業者を入力してください");

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_shipped", {
    p_transaction_id: id,
    p_carrier: carrier,
    p_tracking_number: trackingNumber,
  });

  if (error) {
    back(
      id,
      error.code === "P0001" ? error.message : "発送を連絡できませんでした。もう一度お試しください",
    );
  }

  refresh(id);
  back(id);
}

// 落札者: 商品を受け取ったことを連絡する(取引が完了する)
export async function markReceived(formData: FormData) {
  const id = transactionId(formData);

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_received", {
    p_transaction_id: id,
  });

  if (error) {
    back(
      id,
      error.code === "P0001" ? error.message : "受け取りを連絡できませんでした。もう一度お試しください",
    );
  }

  refresh(id);
  back(id);
}

export type SendMessageResult = { ok: true } | { ok: false; error: string };

// 取引の相手にメッセージを送る
export async function sendMessage(
  id: string,
  body: string,
): Promise<SendMessageResult> {
  const message = body.trim();

  if (!UUID_PATTERN.test(id)) {
    return { ok: false, error: "取引が見つかりません" };
  }
  if (message.length < 1) {
    return { ok: false, error: "メッセージを入力してください" };
  }
  if (message.length > 2000) {
    return { ok: false, error: "メッセージは2000文字以内で入力してください" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  // 取引の当事者で、自分の名前のメッセージだけが保存できる(RLSで制限されている)
  const { error } = await supabase.from("transaction_messages").insert({
    transaction_id: id,
    sender_id: user.id,
    kind: "user",
    body: message,
  });

  if (error) {
    return { ok: false, error: "送信できませんでした。もう一度お試しください" };
  }

  revalidatePath(`/transactions/${id}`);
  return { ok: true };
}

// 発送前の取引をキャンセルする(出品者・落札者のどちらでも可。理由が必要)
export async function cancelTrade(formData: FormData) {
  const id = transactionId(formData);
  const reason = text(formData, "reason");

  if (!reason) back(id, "キャンセルの理由を入力してください");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_transaction", {
    p_transaction_id: id,
    p_reason: reason,
  });

  if (error) {
    back(
      id,
      error.code === "P0001" ? error.message : "キャンセルできませんでした。もう一度お試しください",
    );
  }

  refresh(id);
  revalidatePath("/mypage");
  back(id);
}

// 取引相手を評価する(完了またはキャンセルされた取引で、1回だけ)
export async function submitRating(formData: FormData) {
  const id = transactionId(formData);
  const rating = text(formData, "rating");
  const comment = text(formData, "comment");

  if (!rating) back(id, "評価を選択してください");

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_rating", {
    p_transaction_id: id,
    p_rating: rating,
    p_comment: comment,
  });

  if (error) {
    back(
      id,
      error.code === "P0001" ? error.message : "評価を送れませんでした。もう一度お試しください",
    );
  }

  refresh(id);
  revalidatePath("/mypage");
  back(id);
}
