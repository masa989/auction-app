import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, UserRound } from "lucide-react";
import { RatingSummary } from "@/components/rating-summary";
import { formatDateTime, maskName } from "@/lib/format";
import { ratingMeta } from "@/lib/ratings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "ユーザーの評価",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function UserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-card" />}>
        <UserContent params={params} />
      </Suspense>
    </div>
  );
}

async function UserContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();

  const [{ data: profile }, { data: summaryRows }, { data: rows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, display_name, created_at")
        .eq("id", id)
        .maybeSingle(),
      supabase.rpc("rating_summary", { p_user_id: id }),
      supabase
        .from("ratings")
        .select(
          "id, rating, comment, created_at, rater_id, transactions(items(id, title))",
        )
        .eq("ratee_id", id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  if (!profile) notFound();

  const summary = summaryRows?.[0] ?? { good: 0, normal: 0, bad: 0 };
  const total = summary.good + summary.normal + summary.bad;
  const goodRate = total > 0 ? Math.round((summary.good / total) * 100) : null;
  const ratings = rows ?? [];

  // 評価した人の名前(先頭の1文字だけ表示する)
  const raterIds = [...new Set(ratings.map((r) => r.rater_id))];
  const { data: raters } = raterIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", raterIds)
    : { data: [] };
  const names = new Map((raters ?? []).map((p) => [p.id, p.display_name]));

  return (
    <div className="space-y-4">
      <section className="rounded-md bg-card p-4 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <UserRound className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold">{profile.display_name}</h1>
            <p className="text-xs text-muted-foreground">
              登録日:{" "}
              {new Date(profile.created_at).toLocaleDateString("ja-JP", {
                timeZone: "Asia/Tokyo",
              })}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4">
          <RatingSummary {...summary} className="text-sm" />
          <span className="text-sm text-muted-foreground">
            評価 {total}件
            {goodRate !== null && ` ・ 良い評価 ${goodRate}%`}
          </span>
        </div>
      </section>

      <section className="rounded-md bg-card shadow-sm">
        <h2 className="border-b px-4 py-3 text-lg font-bold">
          <span className="flex items-center gap-2 border-l-4 border-primary pl-3">
            <Star className="size-5" />
            受け取った評価
          </span>
        </h2>

        {ratings.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            まだ評価はありません。
          </p>
        ) : (
          <ul className="divide-y">
            {ratings.map((row) => {
              const meta = ratingMeta(row.rating);
              const Icon = meta.icon;
              const item = row.transactions?.items;
              return (
                <li key={row.id} className="flex gap-3 p-4">
                  <Icon className={`mt-0.5 size-5 shrink-0 ${meta.color}`} />
                  <div className="min-w-0 flex-1 space-y-1 text-sm">
                    <p className="font-bold">{meta.label}</p>
                    {row.comment && (
                      <p className="whitespace-pre-wrap break-words">{row.comment}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {maskName(names.get(row.rater_id) ?? "ユーザー")} ・{" "}
                      {formatDateTime(row.created_at)}
                      {item && (
                        <>
                          {" "}・{" "}
                          <Link
                            href={`/items/${item.id}`}
                            className="text-sky-700 hover:underline"
                          >
                            {item.title}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
