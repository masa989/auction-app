import { Meh, ThumbsDown, ThumbsUp } from "lucide-react";

// 評価の件数(良い / どちらでもない / 悪い)
export function RatingSummary({
  good,
  normal,
  bad,
  className = "",
}: {
  good: number;
  normal: number;
  bad: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-3 text-xs text-muted-foreground ${className}`}
      aria-label={`評価: 良い${good}件、どちらでもない${normal}件、悪い${bad}件`}
    >
      <span className="inline-flex items-center gap-1">
        <ThumbsUp className="size-3.5 text-primary" />
        {good}
      </span>
      <span className="inline-flex items-center gap-1">
        <Meh className="size-3.5" />
        {normal}
      </span>
      <span className="inline-flex items-center gap-1">
        <ThumbsDown className="size-3.5 text-destructive" />
        {bad}
      </span>
    </span>
  );
}
