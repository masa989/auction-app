import {
  BookOpen,
  Camera,
  Dumbbell,
  Gamepad2,
  Laptop,
  Package,
  Shirt,
  Sofa,
  type LucideIcon,
} from "lucide-react";

// カテゴリ名に合わせたアイコン(見つからないときは、箱のアイコン)
const ICONS: Record<string, LucideIcon> = {
  "ファッション": Shirt,
  "家電・AV・カメラ": Camera,
  "パソコン・周辺機器": Laptop,
  "ホビー・おもちゃ": Gamepad2,
  "本・雑誌・CD": BookOpen,
  "スポーツ・レジャー": Dumbbell,
  "生活・インテリア": Sofa,
  "その他": Package,
};

export function categoryIcon(name: string): LucideIcon {
  return ICONS[name] ?? Package;
}
