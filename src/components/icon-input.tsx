import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";

// 左側にアイコンが付いた入力欄
export function IconInput({
  icon,
  className = "",
  ...props
}: { icon: ReactNode } & ComponentProps<typeof Input>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
        {icon}
      </span>
      <Input className={`pl-9 ${className}`} {...props} />
    </div>
  );
}
