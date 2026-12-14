import { normalizeBlogRecord, normalizeMediaList, isValidMediaUrl } from '../utils/media.js';
import { MAX_BLOG_WORDS, validateWordLimit } from '../utils/wordCount.js';

export const DEFAULT_API_BASE_URL = 'http://localhost:3001';

let overrideApiBaseUrl = null;

export function setApiBaseUrl(url) {
  overrideApiBaseUrl = url ? url.replace(/\/+$/, '') : null;
}

export function resetApiBaseUrl() {
  overrideApiBaseUrl = null;
}

export function getApiBaseUrl() {
  if (overrideApiBaseUrl) {
    return overrideApiBaseUrl;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

class BlogApiError extends Error {
  constructor(message, { status = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'BlogApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function requestJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    throw new BlogApiError(
      `Cannot connect to the blog API server (${getApiBaseUrl()}). Please verify JSON Server is running.`,
      { isNetworkError: true }
    );
  }

  if (!response.ok) {
    let details = '';
    try {
      const body = await response.text();
      if (body) {
        details = `: ${body.slice(0, 140)}`;
      }
    } catch {
      // Ignore response body read error
    }
    throw new BlogApiError(
      `API request failed with status ${response.status} ${response.statusText}${details}`,
      { status: response.status }
    );
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function validateBlogPayload(payload) {
  const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
  const author = typeof payload?.author === 'string' ? payload.author.trim() : '';
  const category = typeof payload?.category === 'string' ? payload.category.trim() : '';
  const content = typeof payload?.content === 'string' ? payload.content.trim() : '';
  const images = normalizeMediaList(payload?.images || []);
  const videos = normalizeMediaList(payload?.videos || []);

  if (!title) {
    throw new BlogApiError('Blog title is required.');
  }
  if (!author) {
    throw new BlogApiError('Author name is required.');
  }
  if (!content) {
    throw new BlogApiError('Blog content cannot be empty.');
  }

  const wordValidation = validateWordLimit(content, MAX_BLOG_WORDS);
  if (wordValidation.isOverLimit) {
    throw new BlogApiError(wordValidation.error);
  }

  for (const img of images) {
    if (!isValidMediaUrl(img.url)) {
      throw new BlogApiError(`Invalid image URL: "${img.url}"`);
    }
  }
  for (const vid of videos) {
    if (!isValidMediaUrl(vid.url)) {
      throw new BlogApiError(`Invalid video URL: "${vid.url}"`);
    }
  }

  return {
    title,
    author,
    category: category || 'General',
    content,
    images,
    videos,
  };
}

/**
 * Fetch all blogs, optionally filtered by keyword using JSON Server's `q` search query.
 * @param {{ query?: string, signal?: AbortSignal }} params
 */
export async function fetchBlogs({ query = '', signal } = {}) {
  const baseUrl = getApiBaseUrl();
  const params = new URLSearchParams();
  params.set('_sort', 'createdAt');
  params.set('_order', 'desc');
  const trimmedQuery = query.trim();
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }

  const data = await requestJson(`${baseUrl}/blogs?${params.toString()}`, { signal });
  if (!Array.isArray(data)) {
    throw new BlogApiError('Unexpected API response format: expected a list of blogs.');
  }
  return data.map(normalizeBlogRecord).filter(Boolean);
}

/**
 * Fetch a single blog post by ID.
 * @param {string | number} id
 * @param {{ signal?: AbortSignal }} options
 */
export async function fetchBlogById(id, { signal } = {}) {
  const baseUrl = getApiBaseUrl();
  const data = await requestJson(`${baseUrl}/blogs/${encodeURIComponent(id)}`, { signal });
  return normalizeBlogRecord(data);
}

/**
 * Create a new blog post after validating word limit and media URLs.
 * @param {object} payload
 */
export async function createBlog(payload) {
  const clean = validateBlogPayload(payload);
  const now = new Date().toISOString();
  const baseUrl = getApiBaseUrl();

  const created = await requestJson(`${baseUrl}/blogs`, {
    method: 'POST',
    body: JSON.stringify({
      ...clean,
      createdAt: now,
      updatedAt: now,
    }),
  });

  return normalizeBlogRecord(created);
}

/**
 * Update an existing blog post by ID.
 * @param {string | number} id
 * @param {object} payload
 */
export async function updateBlog(id, payload) {
  const clean = validateBlogPayload(payload);
  const now = new Date().toISOString();
  const baseUrl = getApiBaseUrl();

  const updated = await requestJson(`${baseUrl}/blogs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...clean,
      createdAt: payload?.createdAt || now,
      updatedAt: now,
    }),
  });

  return normalizeBlogRecord(updated);
}

/**
 * Delete a blog post by ID.
 * @param {string | number} id
 */
export async function deleteBlog(id) {
  const baseUrl = getApiBaseUrl();
  await requestJson(`${baseUrl}/blogs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return id;
}

export { BlogApiError };
