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

  if (now === 0) return <span>残り --</span>;

  const diff = new Date(endAt).getTime() - now;
  // 終了済みは灰色、残り24時間未満は赤で目立たせる
  const className =
    diff <= 0
      ? "text-muted-foreground"
      : diff < 86_400_000
        ? "font-bold text-primary"
        : undefined;

  return (
    <span className={className}>
      {formatRemaining(endAt, now)}
    </span>
  );
}
