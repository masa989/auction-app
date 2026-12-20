"use client";

import { useEffect } from "react";
import { markAnnouncementsSeen } from "@/app/notifications/actions";

// 「運営からのお知らせ」を開いたことを記録する(画面には何も表示しない)。
// 開いたその画面では「NEW」を残し、次に別の画面へ移ったときに、未読の件数が減る
export function MarkAnnouncementsSeen() {
  useEffect(() => {
    void markAnnouncementsSeen();
  }, []);

  return null;
}
