// 画像を、アップロードの前に縮小・圧縮する(ブラウザの中で行う)
// 保存容量と、表示のたびにかかる通信量を減らすため

const MAX_SIZE = 1600; // 長い辺の最大(ピクセル)
const QUALITY = 0.85;

export async function compressImage(file: File): Promise<File> {
  try {
    // 写真の向き(EXIF)を反映して読み込む
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });

    const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );

    // WebPにできない環境や、小さくならなかった場合は、元の画像をそのまま使う
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) {
      return file;
    }

    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}
