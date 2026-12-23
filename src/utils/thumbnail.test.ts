import { describe, expect, it } from 'vitest'
import { pickThumbnail, resolveThumbnailUrl, showPlaceholder } from './thumbnail'

const small = { width: 280, height: 157, aspectRatio: '16:9', fileUrl: 'https://s3.example/small.jpg' }
const medium = { width: 850, height: 480, aspectRatio: '16:9', fileUrl: 'https://s3.example/medium.jpg' }
const square = { width: 1400, height: 1400, aspectRatio: '1:1', fileUrl: 'https://s3.example/square.jpg' }

describe('pickThumbnail', () => {
  it('uses the thumbnails array when the server stores images externally', () => {
    const video = { thumbnailPath: null, previewPath: null, thumbnails: [square, medium, small] }

    expect(pickThumbnail(video, 280)).toBe(small.fileUrl)
    expect(pickThumbnail(video, 640)).toBe(medium.fileUrl)
  })

  it('falls back to the largest widescreen image, then to any shape', () => {
    expect(pickThumbnail({ thumbnailPath: null, thumbnails: [medium, square, small] }, 1920)).toBe(medium.fileUrl)
    expect(pickThumbnail({ thumbnailPath: null, thumbnails: [square] }, 280)).toBe(square.fileUrl)
  })

  it('keeps working with servers that only return the legacy paths', () => {
    expect(pickThumbnail({ thumbnailPath: '/t.jpg' }, 280)).toBe('/t.jpg')
    expect(pickThumbnail({ thumbnailPath: null, previewPath: '/p.jpg', thumbnails: [] }, 280)).toBe('/p.jpg')
    expect(pickThumbnail({ thumbnailPath: null }, 280)).toBe('')
  })
})

describe('resolveThumbnailUrl', () => {
  it('handles absolute URLs, legacy paths and missing values', () => {
    expect(resolveThumbnailUrl('https://s3.example/a.jpg', 'video.example')).toBe('https://s3.example/a.jpg')
    expect(resolveThumbnailUrl('/a.jpg', 'video.example')).toBe('https://video.example/a.jpg')
    expect(resolveThumbnailUrl('', 'video.example')).toBe('/placeholder.png')
    expect(resolveThumbnailUrl(null, 'video.example')).toBe('/placeholder.png')
  })
})

describe('showPlaceholder', () => {
  it('replaces a broken image with the placeholder', () => {
    const img = document.createElement('img')
    img.src = 'https://video.example/gone.jpg'
    img.addEventListener('error', showPlaceholder)
    img.dispatchEvent(new Event('error'))

    expect(img.getAttribute('src')).toBe('/placeholder.png')
  })
})
