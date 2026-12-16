"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// 取引ページを開いている間、新しいメッセージや、取引の進み具合の変化を受け取って、画面を更新する。
// 画面には何も表示しない。
export function LiveTradeUpdates({ transactionId }: { transactionId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    const refreshSoon = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => router.refresh(), 300);
    };

    const channel = supabase
      .channel(`trade-${transactionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "transaction_messages",
          filter: `transaction_id=eq.${transactionId}`,
        },
        refreshSoon,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "transactions",
          filter: `id=eq.${transactionId}`,
        },
        refreshSoon,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ratings",
          filter: `transaction_id=eq.${transactionId}`,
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

    const onVisible = () => {
      if (document.visibilityState === "visible") refreshSoon();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(debounce);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [transactionId, router]);

  return null;
}
