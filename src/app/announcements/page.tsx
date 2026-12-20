import { Suspense } from "react";
import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { AnnouncementList } from "@/components/announcement-list";

export const metadata: Metadata = {
  title: "運営からのお知らせ",
};

export default function AnnouncementsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="rounded-md bg-card shadow-sm">
        <h1 className="border-b px-4 py-4 text-lg font-bold">
          <span className="flex items-center gap-2 border-l-4 border-primary pl-3">
            <Megaphone className="size-5" />
            運営からのお知らせ
          </span>
        </h1>
        <Suspense fallback={<div className="h-64 animate-pulse bg-card" />}>
          <AnnouncementList seenAt={null} />
        </Suspense>
      </div>
    </div>
  );
}
