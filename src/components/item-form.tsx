"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Tag, X } from "lucide-react";
import { createItem } from "@/app/items/new/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDurationOptions } from "@/lib/auction-config";
import { compressImage } from "@/lib/compress-image";
import { createClient } from "@/lib/supabase/client";

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB(Storageバケットの上限と同じ)
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const FIELD_CLASS =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50";

type Category = { id: number; name: string };
type Picked = { key: string; file: File; url: string };

export function ItemForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // 画面を離れるときに、プレビュー用のURLを解放する
  const pickedRef = useRef<Picked[]>([]);
  useEffect(() => {
    pickedRef.current = picked;
  }, [picked]);
  useEffect(() => {
    return () => pickedRef.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // 同じファイルを選び直せるようにする
    setError(null);

    const accepted: Picked[] = [];
    for (const file of files) {
      if (!(file.type in EXTENSIONS)) {
        setError("画像は JPEG / PNG / WebP のみ選択できます");
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError("1枚あたり5MB以下の画像を選択してください");
        continue;
      }
      accepted.push({
        key: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      });
    }

    const room = MAX_IMAGES - picked.length;
    if (accepted.length > room) {
      setError(`画像は最大${MAX_IMAGES}枚までです`);
      accepted.slice(room).forEach((p) => URL.revokeObjectURL(p.url));
    }
    setPicked([...picked, ...accepted.slice(0, Math.max(room, 0))]);
  }

  function removeImage(key: string) {
    const target = picked.find((p) => p.key === key);
    if (target) URL.revokeObjectURL(target.url);
    setPicked(picked.filter((p) => p.key !== key));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const categoryId = Number(form.get("category"));
    const startPrice = Number(form.get("start_price"));
    const durationMinutes = Number(form.get("duration"));

    if (!title) return setError("商品名を入力してください");
    if (!categoryId) return setError("カテゴリを選択してください");
    if (!Number.isInteger(startPrice) || startPrice < 1) {
      return setError("開始価格は1円以上の整数で入力してください");
    }
    if (picked.length < 1) return setError("画像を1枚以上選択してください");

    setPending(true);
    const supabase = createClient();
    const uploaded: string[] = [];

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setPending(false);
        router.push("/login?next=/items/new");
        return;
      }

      // 画像は「ユーザーID/ランダムなID.拡張子」の名前で保存する
      for (const original of picked) {
        // 縮小・圧縮してからアップロードする(失敗したときは元の画像を使う)
        const image = await compressImage(original.file);
        const path = `${user.id}/${crypto.randomUUID()}.${EXTENSIONS[image.type]}`;
        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(path, image, {
            contentType: image.type,
            cacheControl: "31536000",
          });
        if (uploadError) throw new Error("画像のアップロードに失敗しました");
        uploaded.push(path);
      }

      const result = await createItem({
        title,
        description,
        categoryId,
        startPrice,
        durationMinutes,
        imagePaths: uploaded,
      });
      if ("error" in result) throw new Error(result.error);

      router.push(`/items/${result.id}`);
      router.refresh();
    } catch (e) {
      // 失敗したら、アップロード済みの画像を消しておく
      if (uploaded.length > 0) {
        await supabase.storage.from("item-images").remove(uploaded);
      }
      setError(e instanceof Error ? e.message : "出品に失敗しました");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label>
          商品画像(1〜{MAX_IMAGES}枚)
        </Label>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {picked.map((p, index) => (
            <div
              key={p.key}
              className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              {index === 0 && (
                <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
                  表紙
                </span>
              )}
              <button
                type="button"
                onClick={() => removeImage(p.key)}
                disabled={pending}
                aria-label="この画像を削除"
                className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
          {picked.length < MAX_IMAGES && (
            <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border border-dashed text-center text-xs text-muted-foreground hover:bg-muted">
              画像を追加
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={handleFiles}
                disabled={pending}
              />
            </label>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          JPEG / PNG / WebP、1枚5MBまで。1枚目が一覧の表紙になります。
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">商品名</Label>
        <Input id="title" name="title" maxLength={100} required disabled={pending} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">カテゴリ</Label>
        <select
          id="category"
          name="category"
          defaultValue=""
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
          rows={6}
          maxLength={5000}
          disabled={pending}
          className={`${FIELD_CLASS} py-2`}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start_price">開始価格(円)</Label>
          <Input
            id="start_price"
            name="start_price"
            type="number"
            min={1}
            max={10000000}
            step={1}
            inputMode="numeric"
            required
            disabled={pending}
          />
          <p className="text-xs text-muted-foreground">
            入札は、現在価格に100円以上を上乗せした金額から受け付けます。
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="duration">開催期間</Label>
          <select
            id="duration"
            name="duration"
            defaultValue="10080"
            disabled={pending}
            className={`${FIELD_CLASS} h-9`}
          >
            {getDurationOptions().map((option) => (
              <option key={option.minutes} value={option.minutes}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            出品した時刻から数えて終了します。
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        <Tag className="size-4" />
        {pending ? "出品しています..." : "出品する"}
      </Button>
    </form>
  );
}
