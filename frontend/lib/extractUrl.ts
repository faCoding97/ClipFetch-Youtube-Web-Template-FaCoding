const SUPPORTED_URL_REGEX = /https?:\/\/(?:www\.|m\.)?(?:(?:youtube\.com\/(?:watch\?[^\s<>"']*v=[\w-]{11}[^\s<>"']*|shorts\/[\w-]{11}[^\s<>"']*)|youtu\.be\/[\w-]{11}[^\s<>"']*)|(?:instagram\.com\/(?:p|reel|reels|tv)\/[A-Za-z0-9_-]+\/?[^\s<>"']*))/i

function stripTrailingPunctuation(url: string) {
  return url.replace(/[),.;!?\]}]+$/g, '')
}

function normalizeYouTube(parsed: URL) {
  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '')

  if (hostname === 'youtu.be') {
    const videoId = parsed.pathname.split('/').filter(Boolean)[0]
    if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null
    return `https://youtu.be/${videoId}`
  }

  if (hostname === 'youtube.com' || hostname === 'm.youtube.com') {
    if (parsed.pathname === '/watch') {
      const videoId = parsed.searchParams.get('v')
      if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null
      return `https://www.youtube.com/watch?v=${videoId}`
    }

    if (parsed.pathname.startsWith('/shorts/')) {
      const videoId = parsed.pathname.split('/').filter(Boolean)[1]
      if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null
      return `https://www.youtube.com/shorts/${videoId}`
    }
  }

  return null
}

function normalizeInstagram(parsed: URL) {
  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '')
  if (hostname !== 'instagram.com' && hostname !== 'm.instagram.com') return null

  const [type, shortcode] = parsed.pathname.split('/').filter(Boolean)
  if (!type || !shortcode) return null
  const normalizedType = type === 'reels' ? 'reel' : type
  if (!['p', 'reel', 'tv'].includes(normalizedType)) return null
  if (!/^[A-Za-z0-9_-]{5,120}$/.test(shortcode)) return null

  return `https://www.instagram.com/${normalizedType}/${shortcode}/`
}

export function extractSupportedUrl(text: string): string | null {
  const match = text.match(SUPPORTED_URL_REGEX)
  if (!match?.[0]) return null

  try {
    const rawUrl = stripTrailingPunctuation(match[0])
    const parsed = new URL(rawUrl)
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return normalizeYouTube(parsed) || normalizeInstagram(parsed)
  } catch {
    return null
  }
}

export const extractYouTubeUrl = extractSupportedUrl
