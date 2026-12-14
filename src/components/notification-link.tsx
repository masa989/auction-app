"use client";

import { useTransition, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markRead } from "@/app/notifications/actions";

// お知らせの1行。押すと、そのお知らせを既読にしてから、商品ページへ移動する
export function NotificationLink({
  notificationId,
  href,
  unread,
  className,
  children,
}: {
  notificationId: string;
  href: string;
  unread: boolean;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!unread) return; // すでに既読なら、そのまま移動する

    // 別タブで開く操作のときは、通常どおり開きつつ、裏で既読にする
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      void markRead(notificationId);
      return;
    }

    // 既読にし終えてから移動する(移動先のヘッダーに、減った件数を反映するため)
    event.preventDefault();
    startTransition(async () => {
      await markRead(notificationId);
      router.push(href);
    });
  }

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
