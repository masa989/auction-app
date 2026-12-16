import { Suspense } from "react";
import Link from "next/link";
import { KeyRound, Lock, LogIn, Mail, UserPlus, UserRound } from "lucide-react";
import { login, signup } from "./actions";
import { IconInput } from "@/components/icon-input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";

type SearchParams = Promise<{
  mode?: string;
  error?: string;
  message?: string;
  next?: string;
}>;

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-md items-center px-4 py-12">
      <Suspense
        fallback={<div className="h-96 w-full animate-pulse rounded-xl bg-card" />}
      >
        <LoginCard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginCard({ searchParams }: { searchParams: SearchParams }) {
  const { mode, error, message, next } = await searchParams;
  const isSignup = mode === "signup";

  const switchHref = `/login?${new URLSearchParams({
    ...(isSignup ? {} : { mode: "signup" }),
    ...(next ? { next } : {}),
  }).toString()}`;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isSignup ? <UserPlus className="size-5" /> : <LogIn className="size-5" />}
          {isSignup ? "新規登録" : "ログイン"}
        </CardTitle>
        <CardDescription>
          {isSignup
            ? "メールアドレスとパスワードでアカウントを作成します"
            : "メールアドレスとパスワードでログインします"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={isSignup ? signup : login} className="space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />

          {isSignup && (
            <div className="space-y-2">
              <Label htmlFor="display_name">ユーザー名</Label>
              <IconInput
                icon={<UserRound />}
                id="display_name"
                name="display_name"
                maxLength={30}
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">メールアドレス</Label>
            <IconInput
              icon={<Mail />}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">パスワード</Label>
            <IconInput
              icon={<Lock />}
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 8 : undefined}
              required
            />
            {isSignup && (
              <p className="text-xs text-muted-foreground">8文字以上</p>
            )}
            {!isSignup && (
              <p className="text-right text-xs">
                <Link
                  href="/login/forgot"
                  className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                >
                  <KeyRound className="size-3.5" />
                  パスワードをお忘れの方はこちら
                </Link>
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-muted-foreground">{message}</p>
          )}

          <Button type="submit" className="w-full font-bold">
            {isSignup ? <UserPlus /> : <LogIn />}
            {isSignup ? "登録する" : "ログイン"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isSignup ? "すでにアカウントをお持ちの方は " : "アカウントをお持ちでない方は "}
          <Link href={switchHref} className="underline underline-offset-4">
            {isSignup ? "ログイン" : "新規登録"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
