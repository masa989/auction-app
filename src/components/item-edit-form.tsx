"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateItem } from "@/app/items/[id]/edit/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELD_CLASS =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50";

type Category = { id: number; name: string };

export function ItemEditForm({
  item,
  categories,
}: {
  item: {
    id: string;
    title: string;
    description: string;
    categoryId: number | null;
  };
  categories: Category[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const categoryId = Number(form.get("category"));

    if (!title) return setError("商品名を入力してください");
    if (!categoryId) return setError("カテゴリを選択してください");

    setPending(true);
    const result = await updateItem(item.id, { title, description, categoryId });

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
        画像・開始価格・開催期間は、出品後に変更できません。変更したい場合は、この商品を削除して、出品し直してください。
      </p>

      <div className="space-y-2">
        <Label htmlFor="title">商品名</Label>
        <Input
          id="title"
          name="title"
          defaultValue={item.title}
          maxLength={100}
          required
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">カテゴリ</Label>
        <select
          id="category"
          name="category"
          defaultValue={item.categoryId === null ? "" : String(item.categoryId)}
          required
          disabled={pending}
          className={`${FIELD_CLASS} h-9`}
        >
          <option value="" disabled>
            選択してください
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">商品の説明</Label>
        <textarea
          id="description"
          name="description"
          rows={8}
          maxLength={5000}
          defaultValue={item.description}
          disabled={pending}
          className={`${FIELD_CLASS} py-2`}
        />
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
          {pending ? "保存しています..." : "保存する"}
        </Button>
      </div>
    </form>
  );
}
