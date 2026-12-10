// プロフィール画像を、アップロード前にブラウザ上で縮小して JPEG にする。
// 長辺を maxEdge(px)以下にし、元より大きくはしない。透明部分は白で塗る(JPEG は透明を持てないため)。
export const MAX_EDGE = 512;
export const QUALITY = 0.85;

export async function resizeImage(file, { maxEdge = MAX_EDGE, quality = QUALITY } = {}) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    throw new Error('Not an image file');
  }

  // from-image: スマホで撮った写真の向き(EXIF)を反映する
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    // Safari は WebP を出力できないことがあるため JPEG にする
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('Failed to encode image');
    return blob;
  } finally {
    if (typeof bitmap.close === 'function') bitmap.close();
  }
}
