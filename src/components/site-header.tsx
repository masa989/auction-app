import { Suspense } from "react";
import Link from "next/link";
import { Gavel, Search } from "lucide-react";
import { AuthButton } from "@/components/auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Gavel className="size-5" />
          <span>オークション</span>
        </Link>

        <form action="/items" className="relative hidden max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            placeholder="キーワードで探す"
            className="pl-9"
          />
        </form>

        <nav className="ml-auto flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/items/new">出品する</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/mypage">マイページ</Link>
          </Button>
          <Suspense
            fallback={<div className="h-8 w-20 animate-pulse rounded-md bg-muted" />}
          >
            <AuthButton />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
