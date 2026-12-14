import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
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
import { requestPasswordReset } from "../password-actions";

export const metadata: Metadata = {
  title: "パスワードの再設定",
};

type SearchParams = Promise<{ error?: string; sent?: string }>;

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-md items-center px-4 py-12">
      <Suspense
        fallback={<div className="h-72 w-full animate-pulse rounded-xl bg-card" />}
      >
        <ForgotCard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ForgotCard({ searchParams }: { searchParams: SearchParams }) {
  const { error, sent } = await searchParams;

  if (sent === "1") {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>メールをご確認ください</CardTitle>
          <CardDescription>
            登録されているメールアドレスの場合、パスワード再設定用のメールを送信しました。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            メール内のリンクを開いて、新しいパスワードを設定してください。
            リンクの有効期限は1時間です。届かない場合は、迷惑メールフォルダもご確認ください。
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">ログイン画面へ</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>パスワードの再設定</CardTitle>
        <CardDescription>
          登録したメールアドレスを入力してください。再設定用のメールをお送りします。
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={requestPasswordReset} className="space-y-4">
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

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full font-bold">
            再設定用のメールを送る
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="underline underline-offset-4">
            ログイン画面へ戻る
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
