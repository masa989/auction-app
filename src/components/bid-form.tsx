"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { placeBid } from "@/app/items/[id]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const QUICK_ADDS = [0, 500, 1000];

export function BidForm({
  itemId,
  minBid,
}: {
  itemId: string;
  minBid: number;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(minBid));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const value = Number(amount);
  const valid = amount !== "" && Number.isInteger(value) && value >= minBid;

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await placeBid(itemId, value);
      if (!result.ok) {
        setError(result.error);
        setConfirming(false);
        return;
      }
      router.refresh();
    });
  }

  if (confirming) {
    return (
      <div className="space-y-3">
        <p className="text-sm">
          <span className="text-2xl font-bold text-primary">
            {value.toLocaleString("ja-JP")}円
          </span>{" "}
          で入札します。入札後は取り消せません。
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => setConfirming(false)}
            disabled={pending}
          >
            戻る
          </Button>
          <Button
            type="button"
            className="flex-1 font-bold"
            onClick={submit}
            disabled={pending}
          >
            {pending ? "入札しています..." : "入札を確定する"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="bid-amount">入札金額(円)</Label>
        <Input
          id="bid-amount"
          type="number"
          inputMode="numeric"
          min={minBid}
          step={1}
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            setError(null);
          }}
          className="h-11 text-right text-lg font-bold"
        />
        <p className="text-xs text-muted-foreground">
          {minBid.toLocaleString("ja-JP")}円以上で入札できます
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_ADDS.map((add) => (
          <Button
            key={add}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setAmount(String(minBid + add));
              setError(null);
            }}
          >
            {add === 0 ? "最低額" : `+${add.toLocaleString("ja-JP")}円`}
          </Button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}{" "}
          <button
            type="button"
            onClick={() => router.refresh()}
            className="underline"
          >
            最新の状態に更新
          </button>
        </p>
      )}

      <Button
        type="button"
        className="h-11 w-full text-base font-bold"
        disabled={!valid}
        onClick={() => setConfirming(true)}
      >
        入札する
      </Button>
    </div>
  );
}
