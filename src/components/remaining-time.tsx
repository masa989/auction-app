"use client";

import { useSyncExternalStore } from "react";
import { formatRemaining } from "@/lib/format";

// 全カードで1つのタイマーを共有し、30秒ごとに現在時刻を更新する
let currentTime = 0; // 0 = まだ計測していない
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    currentTime = Date.now();
    timer = setInterval(() => {
      currentTime = Date.now();
      listeners.forEach((notify) => notify());
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function RemainingTime({ endAt }: { endAt: string }) {
  const now = useSyncExternalStore(
    subscribe,
    () => currentTime,
    () => 0, // サーバー側では時刻を読まない
  );

  return <span>{now === 0 ? "残り --" : formatRemaining(endAt, now)}</span>;
}
