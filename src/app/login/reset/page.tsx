import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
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
import { createClient } from "@/lib/supabase/server";
import { updatePassword } from "../password-actions";

export const metadata: Metadata = {
  title: "新しいパスワードの設定",
};

type SearchParams = Promise<{ error?: string; done?: string }>;

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-md items-center px-4 py-12">
      <Suspense
        fallback={<div className="h-80 w-full animate-pulse rounded-xl bg-card" />}
      >
        <ResetCard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ResetCard({ searchParams }: { searchParams: SearchParams }) {
  const { error, done } = await searchParams;

  if (done === "1") {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>パスワードを変更しました</CardTitle>
          <CardDescription>
            次回から、新しいパスワードでログインできます。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full font-bold">
            <Link href="/">トップページへ</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  // メールのリンクから入っていない(ログイン状態がない)場合は、メール送信の画面へ
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(
      `/login/forgot?error=${encodeURIComponent("メールのリンクから開いてください。リンクが切れている場合は、もう一度メールを送信してください")}`,
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>新しいパスワードの設定</CardTitle>
        <CardDescription>8文字以上で、新しいパスワードを入力してください。</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={updatePassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">新しいパスワード</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm">新しいパスワード(確認)</Label>
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full font-bold">
            パスワードを変更する
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
