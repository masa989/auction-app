"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// 商品の行が更新されたら(入札・終了処理)、画面のデータを取得し直す。
// 画面には何も表示しない。
export function LiveItemUpdates({ itemId }: { itemId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    // 短時間に何度も更新が来ても、まとめて1回だけ再取得する
    const refreshSoon = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => router.refresh(), 300);
    };

    const channel = supabase
      .channel(`item-${itemId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "items",
          filter: `id=eq.${itemId}`,
        },
        refreshSoon,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // 通信が切れて再接続したときは、見逃した更新を取り戻す
          if (connectedBefore) refreshSoon();
          connectedBefore = true;
        }
      });

    // タブに戻ってきたとき(スマホのスリープ復帰など)も最新にする
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshSoon();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(debounce);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [itemId, router]);

  return null;
}
