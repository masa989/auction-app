"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { appendDescription } from "@/app/items/[id]/edit/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const MAX_APPEND = 1000;

export function ItemAppendForm({
  item,
}: {
  item: {
    id: string;
    title: string;
    categoryName: string | null;
    description: string;
  };
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!text.trim()) return setError("追記する内容を入力してください");

    setPending(true);
    const result = await appendDescription(item.id, text);

    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }

    router.push(`/items/${item.id}`);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-md bg-card p-4 shadow-sm md:p-6"
    >
      <p className="rounded bg-muted p-3 text-xs text-muted-foreground">
        商品名、カテゴリ、これまでの説明文は、出品後に変更できません。説明文に、あとから書き足すことだけできます。追記した内容は、取り消せません。
      </p>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">商品名</dt>
          <dd className="font-medium">{item.title}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">カテゴリ</dt>
          <dd>{item.categoryName ?? "なし"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">これまでの説明文</dt>
          <dd className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded border bg-muted/50 p-3 leading-6">
            {item.description || "(説明文はありません)"}
          </dd>
        </div>
      </dl>

      <div className="space-y-2">
        <Label htmlFor="append">追記する内容</Label>
        <textarea
          id="append"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={6}
          maxLength={MAX_APPEND}
          disabled={pending}
          className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50"
        />
        <p className="text-right text-xs text-muted-foreground">
          {text.length} / {MAX_APPEND}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={pending}
          onClick={() => router.push(`/items/${item.id}`)}
        >
          キャンセル
        </Button>
        <Button type="submit" className="flex-1 font-bold" disabled={pending}>
          {pending ? "追記しています..." : "追記する"}
        </Button>
      </div>
    </form>
  );
}
