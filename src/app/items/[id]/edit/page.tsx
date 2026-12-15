import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ItemAppendForm } from "@/components/item-append-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "説明文を追記する",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AppendPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">説明文を追記する</h1>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}
      >
        <AppendLoader params={params} />
      </Suspense>
    </div>
  );
}

async function AppendLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/items/${id}/edit`)}`);
  }

  const { data: item } = await supabase
    .from("items")
    .select("id, seller_id, title, description, bid_count, status, categories(name)")
    .eq("id", id)
    .maybeSingle();

  if (!item) notFound();
  if (item.seller_id !== user.id) redirect(`/items/${id}`);

  if (item.status !== "active") {
    return (
      <div className="rounded-md bg-card p-6 text-sm shadow-sm">
        <p>終了した商品には追記できません。</p>
        <Link
          href={`/items/${id}`}
          className="mt-3 inline-block text-sky-700 hover:underline"
        >
          商品ページへ戻る
        </Link>
      </div>
    );
  }

  return (
    <ItemAppendForm
      item={{
        id: item.id,
        title: item.title,
        categoryName: item.categories?.name ?? null,
        description: item.description,
      }}
    />
  );
}
