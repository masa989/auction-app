import Link from "next/link";
import { login, signup } from "./actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SearchParams = Promise<{
  mode?: string;
  error?: string;
  message?: string;
  next?: string;
}>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { mode, error, message, next } = await searchParams;
  const isSignup = mode === "signup";

  const switchHref = `/login?${new URLSearchParams({
    ...(isSignup ? {} : { mode: "signup" }),
    ...(next ? { next } : {}),
  }).toString()}`;

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{isSignup ? "新規登録" : "ログイン"}</CardTitle>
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
                <Input
                  id="display_name"
                  name="display_name"
                  maxLength={30}
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">パスワード</Label>
              <Input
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
            </div>

            {!isSignup && (
              <p className="text-right text-xs">
                <Link
                  href="/login/forgot"
                  className="text-sky-700 hover:underline"
                >
                  パスワードをお忘れの方はこちら
                </Link>
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}

            <Button type="submit" className="w-full">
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
    </main>
  );
}
