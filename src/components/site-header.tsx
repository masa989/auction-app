import { Suspense } from "react";
import Link from "next/link";
import { Gavel, Search } from "lucide-react";
import { AuthButton } from "@/components/auth-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export function SiteHeader() {
  return (
    <header className="bg-card shadow-sm">
      <div className="h-1 bg-primary" />

      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-2xl font-black italic tracking-tight text-primary"
        >
          <Gavel className="size-6" />
          オークション
        </Link>

        <form
          action="/items"
          className="order-last flex w-full sm:order-none sm:max-w-xl sm:flex-1"
        >
          <input
            name="q"
            type="search"
            placeholder="キーワードから探す"
            className="h-10 min-w-0 flex-1 rounded-l-md border-2 border-r-0 border-primary bg-white px-3 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="flex h-10 items-center gap-1 rounded-r-md bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            <Search className="size-4" />
            検索
          </button>
        </form>

        <nav className="ml-auto flex items-center gap-1">
          <Button asChild size="sm" className="font-bold">
            <Link href="/items/new">出品する</Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
          >
            <Link href="/mypage">マイページ</Link>
          </Button>
          <Suspense
            fallback={<div className="h-8 w-20 animate-pulse rounded-md bg-muted" />}
          >
            <AuthButton />
          </Suspense>
        </nav>
      </div>

      <Suspense fallback={<div className="h-10 border-t" />}>
        <CategoryNav />
      </Suspense>
    </header>
  );
}

async function CategoryNav() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name")
    .order("id");

  if (!data?.length) return null;

  return (
    <nav aria-label="カテゴリ" className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 text-sm">
        <Link
          href="/items"
          className="whitespace-nowrap py-2.5 font-bold hover:text-primary"
        >
          すべて
        </Link>
        {data.map((category) => (
          <Link
            key={category.id}
            href={`/items?category=${category.id}`}
            className="whitespace-nowrap py-2.5 hover:text-primary"
          >
            {category.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}
