import { createClient, type MicroCMSListContent } from "microcms-js-sdk";
import { cacheLife, cacheTag } from "next/cache";

// microCMS の「お知らせ」API(エンドポイント: announcements)の項目
type AnnouncementFields = {
  title: string;
  body: string;
  pinned?: boolean;
  category?: string[];
};

export type Announcement = AnnouncementFields & MicroCMSListContent;

const ENDPOINT = "announcements";
export const ANNOUNCEMENTS_TAG = "announcements";

// 環境変数が未設定のときは null(お知らせが、空として扱われる)
function getClient() {
  const serviceDomain = process.env.MICROCMS_SERVICE_DOMAIN;
  const apiKey = process.env.MICROCMS_API_KEY;
  if (!serviceDomain || !apiKey) return null;
  return createClient({ serviceDomain, apiKey });
}

// 一覧: 公開日が新しい順に最大50件。固定表示のものを先頭に並べる。
// microCMS への問い合わせ(転送量)を減らすため、結果をキャッシュする。
// microCMS で公開・更新・削除したときは、Webhook(/api/revalidate/microcms)でキャッシュを更新する
export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(ANNOUNCEMENTS_TAG);

  const client = getClient();
  if (!client) return [];

  const response = await client.getList<AnnouncementFields>({
    endpoint: ENDPOINT,
    queries: {
      limit: 50,
      orders: "-publishedAt",
      fields: "id,title,pinned,category,publishedAt,revisedAt",
    },
  });

  const pinned = response.contents.filter((item) => item.pinned);
  const others = response.contents.filter((item) => !item.pinned);
  return [...pinned, ...others];
}

// 1件の取得(本文を含む)。見つからないときは null
export async function getAnnouncement(id: string): Promise<Announcement | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(ANNOUNCEMENTS_TAG);

  const client = getClient();
  if (!client) return null;

  try {
    return await client.getListDetail<AnnouncementFields>({
      endpoint: ENDPOINT,
      contentId: id,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("404")) return null;
    throw error;
  }
}

// プレビュー用: 下書きの内容を取得する(キャッシュしない)
export async function getAnnouncementDraft(
  id: string,
  draftKey: string,
): Promise<Announcement | null> {
  const client = getClient();
  if (!client) return null;

  try {
    return await client.getListDetail<AnnouncementFields>({
      endpoint: ENDPOINT,
      contentId: id,
      queries: { draftKey },
    });
  } catch {
    return null;
  }
}
