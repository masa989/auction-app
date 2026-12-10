import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ItemEditForm } from "@/components/item-edit-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "商品を編集",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">商品を編集する</h1>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}
      >
        <EditLoader params={params} />
      </Suspense>
    </div>
  );
}

async function EditLoader({ params }: { params: Promise<{ id: string }> }) {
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
    .select("id, seller_id, title, description, category_id, bid_count, status")
    .eq("id", id)
    .maybeSingle();

  if (!item) notFound();
  if (item.seller_id !== user.id) redirect(`/items/${id}`);

  if (item.bid_count > 0 || item.status !== "active") {
    return (
      <div className="rounded-md bg-card p-6 text-sm shadow-sm">
        <p>入札が入った商品や、終了した商品は編集できません。</p>
        <Link
          href={`/items/${id}`}
          className="mt-3 inline-block text-sky-700 hover:underline"
        >
          商品ページへ戻る
        </Link>
      </div>
    );
  }

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name")
    .order("id");

  return (
    <ItemEditForm
      item={{
        id: item.id,
        title: item.title,
        description: item.description,
        categoryId: item.category_id,
      }}
      categories={categories ?? []}
    />
  );
}
