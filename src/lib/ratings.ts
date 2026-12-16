import { Meh, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";

export type RatingValue = "good" | "normal" | "bad";

export const RATING_OPTIONS: {
  value: RatingValue;
  label: string;
  icon: LucideIcon;
  color: string;
}[] = [
  { value: "good", label: "良い", icon: ThumbsUp, color: "text-primary" },
  { value: "normal", label: "どちらでもない", icon: Meh, color: "text-muted-foreground" },
  { value: "bad", label: "悪い", icon: ThumbsDown, color: "text-destructive" },
];

export function ratingMeta(value: string) {
  return RATING_OPTIONS.find((option) => option.value === value) ?? RATING_OPTIONS[1];
}
