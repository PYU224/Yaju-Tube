import type { Video } from '@/types/video'

const PLACEHOLDER_URL = '/placeholder.png'

type ThumbnailFields = Pick<Video, 'thumbnailPath' | 'previewPath' | 'thumbnails'>

// 動画に使うサムネイルを選ぶ。
// 新しいPeerTubeは thumbnails に大きさ違いの画像を絶対URL（fileUrl）で返す。
// 画像を外部ストレージに置くサーバーでは従来の thumbnailPath / previewPath が
// null になるため、thumbnails を優先し、無い古いサーバーでは従来の値を使う。
export function pickThumbnail(video: ThumbnailFields, minWidth: number): string {
  const available = (video.thumbnails ?? []).filter((thumbnail) => thumbnail.fileUrl)
  // 正方形の画像も混ざるので、一覧の枠に合う16:9を優先する
  const widescreen = available.filter((thumbnail) => thumbnail.aspectRatio === '16:9')
  const candidates = (widescreen.length > 0 ? widescreen : available)
    .sort((a, b) => (a.width ?? 0) - (b.width ?? 0))
  const best = candidates.find((thumbnail) => (thumbnail.width ?? 0) >= minWidth) ?? candidates.at(-1)

  return best?.fileUrl || video.thumbnailPath || video.previewPath || ''
}

// 保存済みの値は、絶対URL（新しい形式）とサーバー内のパス（従来の形式）の両方がありうる
export function resolveThumbnailUrl(source: string | null | undefined, instanceUrl: string): string {
  if (!source) return PLACEHOLDER_URL
  if (/^https?:\/\//i.test(source)) return source
  return `https://${instanceUrl}${source}`
}

export function showPlaceholder(event: Event): void {
  const img = event.target as HTMLImageElement
  // 仮画像自体の読み込みに失敗しても、errorイベントを繰り返さない
  if (img.getAttribute('src') === PLACEHOLDER_URL) return
  img.src = PLACEHOLDER_URL
}
