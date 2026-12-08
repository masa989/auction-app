import { Suspense } from "react";
import type { Metadata } from "next";
import { ItemForm } from "@/components/item-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "出品する",
};

export default function NewItemPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">出品する</h1>
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}
      >
        <ItemFormLoader />
      </Suspense>
    </div>
  );
}

async function ItemFormLoader() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name")
    .order("id");

  return <ItemForm categories={categories ?? []} />;
}
