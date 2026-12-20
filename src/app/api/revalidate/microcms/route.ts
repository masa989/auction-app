import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { ANNOUNCEMENTS_TAG } from "@/lib/microcms";

// microCMS の Webhook を受け取って、お知らせのキャッシュを更新する。
// 公開・更新・削除したときに、すぐ画面に反映されるようにするため
export async function POST(request: NextRequest) {
  const secret = process.env.MICROCMS_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ message: "Webhookのシークレットが未設定です" }, { status: 500 });
  }

  // 本物の microCMS からのリクエストかを、署名で確認する
  const body = await request.text();
  const signature = request.headers.get("x-microcms-signature") ?? "";
  const expected = createHmac("sha256", secret).update(body).digest("hex");

  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    return NextResponse.json({ message: "署名が正しくありません" }, { status: 401 });
  }

  // すぐに古いキャッシュを使わない(次のアクセスで、最新を取得し直す)
  revalidateTag(ANNOUNCEMENTS_TAG, { expire: 0 });
  return NextResponse.json({ revalidated: true });
}
