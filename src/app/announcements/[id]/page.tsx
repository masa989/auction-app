import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Pin } from "lucide-react";
import { RichText } from "@/components/rich-text";
import { getAnnouncement, getAnnouncementDraft } from "@/lib/microcms";

// microCMS のコンテンツIDと、プレビュー用の draftKey の形式
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const DRAFT_KEY_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ draftKey?: string }>;

export default function AnnouncementPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-card" />}>
        <AnnouncementContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AnnouncementContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const { draftKey } = await searchParams;
  if (!ID_PATTERN.test(id)) notFound();

  // microCMS の「プレビュー」から開いたとき(draftKey 付き)は、下書きの内容を表示する
  const previewKey =
    draftKey && DRAFT_KEY_PATTERN.test(draftKey) ? draftKey : null;

  const announcement = previewKey
    ? await getAnnouncementDraft(id, previewKey)
    : await getAnnouncement(id);

  if (!announcement) notFound();

  return (
    <div className="space-y-4">
      {previewKey && <meta name="robots" content="noindex" />}

      <Link
        href="/announcements"
        className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline"
      >
        <ChevronLeft className="size-3.5" />
        お知らせの一覧
      </Link>

      <article className="rounded-md bg-card p-4 shadow-sm md:p-8">
        {previewKey && (
          <p className="mb-4 rounded bg-amber-100 px-3 py-2 text-sm font-bold text-amber-800">
            プレビューです(公開前の内容が表示されています)
          </p>
        )}

        <header className="mb-6 space-y-2 border-b pb-4">
          <p className="flex flex-wrap items-center gap-2">
            {announcement.category?.[0] && (
              <span className="rounded border px-1.5 py-0.5 text-xs text-muted-foreground">
                {announcement.category[0]}
              </span>
            )}
          </p>
          <h1 className="flex items-start gap-2 text-xl font-bold leading-snug md:text-2xl">
            {announcement.pinned && (
              <Pin className="mt-1 size-5 shrink-0 text-primary" />
            )}
            {announcement.title}
          </h1>
          {announcement.publishedAt && (
            <time
              dateTime={announcement.publishedAt}
              className="block text-sm text-muted-foreground"
            >
              {new Date(announcement.publishedAt).toLocaleDateString("ja-JP", {
                timeZone: "Asia/Tokyo",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          )}
        </header>

        <RichText html={announcement.body} />
      </article>
    </div>
  );
}
