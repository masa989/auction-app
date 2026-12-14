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
import { verifyEmailLink } from "./actions";

export const metadata: Metadata = {
  title: "メールの確認",
};

type SearchParams = Promise<{
  token_hash?: string;
  type?: string;
  next?: string;
}>;

// メール内のリンクの受け口。
// リンクを開いただけでは確認せず、ボタンを押したときに確認する。
// (メールソフトやセキュリティ機能が、リンクを自動で先読みして、
//  1回しか使えないリンクを使い切ってしまうのを防ぐため)
export default function ConfirmPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-md items-center px-4 py-12">
      <Suspense
        fallback={<div className="h-56 w-full animate-pulse rounded-xl bg-card" />}
      >
        <ConfirmCard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ConfirmCard({ searchParams }: { searchParams: SearchParams }) {
  const { token_hash: tokenHash, type, next } = await searchParams;

  if (!tokenHash || !type) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>リンクが正しくありません</CardTitle>
          <CardDescription>
            メールのリンクを、そのまま開き直してください。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">ログイン画面へ</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isRecovery = type === "recovery";

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>
          {isRecovery ? "パスワードの再設定" : "メールアドレスの確認"}
        </CardTitle>
        <CardDescription>
          {isRecovery
            ? "下のボタンを押して、新しいパスワードの設定に進んでください。"
            : "下のボタンを押すと、登録が完了します。"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={verifyEmailLink}>
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={next ?? ""} />
          <Button type="submit" className="w-full font-bold">
            {isRecovery ? "パスワードを再設定する" : "登録を完了する"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
