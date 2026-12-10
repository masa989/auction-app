"use client";

import { useSyncExternalStore } from "react";
import { formatCountdown } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

// 商品詳細ページ用の、秒まで表示する残り時間。
// 入札の終了判定はデータベースの時計で行われるため、ブラウザの時計ではなく、
// データベースの時計に合わせて表示する(ブラウザの時計が狂っていても正確)。

let offset = 0; // データベースの時刻 - ブラウザの時刻(ミリ秒)
let synced = false;
let snapshot = 0; // 現在の「秒」(0 = まだ計測していない)
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function nowSeconds() {
  return Math.floor((Date.now() + offset) / 1000);
}

function notify() {
  snapshot = nowSeconds();
  listeners.forEach((listener) => listener());
}

// 毎回「次の秒の切り替わり」を狙って動かす(setIntervalのずれを積み上げない)
function schedule() {
  timer = setTimeout(
    () => {
      notify();
      schedule();
    },
    1000 - ((Date.now() + offset) % 1000) + 10,
  );
}

// データベースの現在時刻を1回だけ取得して、ブラウザとのずれを求める
async function syncClock() {
  const start = Date.now();
  const { data, error } = await createClient().rpc("server_now");
  const end = Date.now();

  if (error || !data) {
    synced = false; // 失敗したら、次に表示されたときにやり直す
    return;
  }
  // 往復にかかった時間の半分を、通信の遅れとして差し引く
  offset = new Date(data).getTime() - (start + end) / 2;
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    snapshot = nowSeconds();
    schedule();
  }
  if (!synced) {
    synced = true;
    void syncClock();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };
}

export function Countdown({ endAt }: { endAt: string }) {
  const seconds = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => 0, // サーバー側では時刻を読まない
  );

  if (seconds === 0) return <span>--</span>;

  const diff = new Date(endAt).getTime() - seconds * 1000;
  // 終了済みは灰色、残り24時間未満は赤で目立たせる
  const className =
    diff <= 0
      ? "text-muted-foreground"
      : diff < 86_400_000
        ? "font-bold text-primary"
        : undefined;

  return (
    <span className={`tabular-nums ${className ?? ""}`}>
      {formatCountdown(diff)}
    </span>
  );
}
