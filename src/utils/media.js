/**
 * Validate that a media URL is safe and syntactically usable in img/video/iframe tags.
 * Allows http(s) URLs, root-relative paths (/media/...), and data URIs for image/video.
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isValidMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return false;
  }
  const url = rawUrl.trim();
  if (!url) {
    return false;
  }
  if (url.startsWith('/')) {
    return url.length > 1 && !url.startsWith('//');
  }
  if (/^data:(image|video)\/[a-zA-Z0-9.+-]+;base64,/i.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Parse a video URL into either an embeddable player (YouTube/Vimeo) or native HTML5 video.
 * @param {string} rawUrl
 */
export function parseVideoSource(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { kind: 'invalid', src: '' };
  }
  const url = rawUrl.trim();
  if (!isValidMediaUrl(url)) {
    return { kind: 'invalid', src: url };
  }

  // YouTube patterns (watch?v=, youtu.be/, shorts/, embed/)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    return {
      kind: 'embed',
      provider: 'YouTube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
      originalUrl: url,
    };
  }

  // Vimeo patterns
  const vimeoMatch = url.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      kind: 'embed',
      provider: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      originalUrl: url,
    };
  }

  return {
    kind: 'native',
    provider: 'Video',
    src: url,
    originalUrl: url,
  };
}

/**
 * Normalize an array of media entries (strings or { url, caption } objects) into clean objects.
 * @param {Array<string | { url?: string, caption?: string }>} items
 * @returns {Array<{ url: string, caption: string }>}
 */
export function normalizeMediaList(items) {
  if (!Array.isArray(items)) {
    return [];
  }
  return items
    .map((item) => {
      if (typeof item === 'string') {
        return { url: item.trim(), caption: '' };
      }
      if (item && typeof item === 'object') {
        return {
          url: typeof item.url === 'string' ? item.url.trim() : '',
          caption: typeof item.caption === 'string' ? item.caption.trim() : '',
        };
      }
      return { url: '', caption: '' };
    })
    .filter((entry) => entry.url.length > 0);
}

/**
 * Normalize a blog record from JSON Server into a consistent shape for UI components.
 * Supports both structured arrays (`images`, `videos`) and simple fallback fields (`imageUrl`, `videoUrl`).
 * @param {object} blog
 */
export function normalizeBlogRecord(blog) {
  if (!blog || typeof blog !== 'object') {
    return null;
  }

  const images = normalizeMediaList(
    Array.isArray(blog.images)
      ? blog.images
      : blog.imageUrl
        ? [{ url: blog.imageUrl, caption: '' }]
        : []
  );

  const videos = normalizeMediaList(
    Array.isArray(blog.videos)
      ? blog.videos
      : blog.videoUrl
        ? [{ url: blog.videoUrl, caption: '' }]
        : []
  );

  return {
    id: blog.id,
    title: typeof blog.title === 'string' ? blog.title : 'Untitled Post',
    author: typeof blog.author === 'string' && blog.author.trim() ? blog.author.trim() : 'Anonymous',
    category: typeof blog.category === 'string' && blog.category.trim() ? blog.category.trim() : 'General',
    content: typeof blog.content === 'string' ? blog.content : '',
    images,
    videos,
    createdAt: blog.createdAt || new Date().toISOString(),
    updatedAt: blog.updatedAt || blog.createdAt || new Date().toISOString(),
  };
}
