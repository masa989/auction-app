"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { relistItem } from "@/app/items/[id]/actions";
import { Button } from "@/components/ui/button";
import { getDurationOptions } from "@/lib/auction-config";

// 入札なしで終了した商品を、同じ内容で出品し直す
export function RelistButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState("10080");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setError(null);
    startTransition(async () => {
      const result = await relistItem(itemId, Number(minutes));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/items/${result.id}`);
    });
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <RefreshCw className="size-4" />
        再出品
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs text-muted-foreground">
        開催期間
        <select
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          disabled={pending}
          className="border-input mt-1 block h-8 w-full rounded-md border bg-transparent px-2 text-sm text-foreground"
        >
          {getDurationOptions().map((option) => (
            <option key={option.minutes} value={option.minutes}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          戻る
        </Button>
        <Button type="button" size="sm" disabled={pending} onClick={run}>
          <RefreshCw className="size-4" />
          {pending ? "出品中..." : "再出品する"}
        </Button>
      </div>
      {error && <p className="max-w-44 text-xs text-destructive">{error}</p>}
    </div>
  );
}
