import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Next.js 16 では middleware.ts の代わりに proxy.ts を使います
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // 静的ファイルと画像最適化を除く、すべてのパスで実行
    // 下記に記載しているファイル以外を使用する際にSupabaseのセッションを走らせるようにする設定
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
