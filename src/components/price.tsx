export function Price({
  value,
  size = "md",
}: {
  value: number;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={`font-bold text-primary ${size === "lg" ? "text-3xl" : "text-lg"}`}
    >
      {value.toLocaleString("ja-JP")}
      <span
        className={`ml-0.5 font-normal ${size === "lg" ? "text-base" : "text-xs"}`}
      >
        円
      </span>
    </span>
  );
}
