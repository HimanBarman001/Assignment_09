import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_BLOG_WORDS,
  countWords,
  trimToMaxWords,
  validateWordLimit,
  estimateReadingTime,
} from '../src/utils/wordCount.js';
import {
  isValidMediaUrl,
  parseVideoSource,
  normalizeMediaList,
  normalizeBlogRecord,
} from '../src/utils/media.js';
import { validateBlogPayload, BlogApiError } from '../src/services/blogApi.js';

test('countWords handles empty, whitespace, multiline, and exact counts', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n\t  '), 0);
  assert.equal(countWords(null), 0);
  assert.equal(countWords('hello'), 1);
  assert.equal(countWords('  hello   world \n new   line '), 4);
});

test('validateWordLimit enforces the 1000-word maximum strictly', () => {
  assert.equal(MAX_BLOG_WORDS, 1000);

  const exact1000 = Array.from({ length: 1000 }, (_, i) => `word${i}`).join(' ');
  const over1001 = `${exact1000} extra`;

  const ok = validateWordLimit(exact1000);
  assert.equal(ok.count, 1000);
  assert.equal(ok.remaining, 0);
  assert.equal(ok.isOverLimit, false);
  assert.equal(ok.isValid, true);
  assert.equal(ok.error, '');

  const fail = validateWordLimit(over1001);
  assert.equal(fail.count, 1001);
  assert.equal(fail.remaining, -1);
  assert.equal(fail.isOverLimit, true);
  assert.equal(fail.isValid, false);
  assert.match(fail.error, /1000-word limit/i);
});

test('trimToMaxWords preserves paragraphs and keeps at most maxWords words', () => {
  const text = 'First paragraph here.\n\nSecond paragraph has more words than allowed.';
  const trimmed = trimToMaxWords(text, 5);
  assert.equal(countWords(trimmed), 5);
  assert.equal(trimmed, 'First paragraph here.\n\nSecond paragraph');
});

test('estimateReadingTime computes reasonable minutes', () => {
  assert.equal(estimateReadingTime(0), 0);
  assert.equal(estimateReadingTime(120), 1);
  assert.equal(estimateReadingTime(450), 3);
});

test('isValidMediaUrl accepts http(s), root-relative, and safe data URLs, rejecting javascript:', () => {
  assert.equal(isValidMediaUrl('https://example.com/photo.jpg'), true);
  assert.equal(isValidMediaUrl('http://localhost:3001/img.png'), true);
  assert.equal(isValidMediaUrl('/media/editorial.svg'), true);
  assert.equal(isValidMediaUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidMediaUrl('javascript:alert(1)'), false);
  assert.equal(isValidMediaUrl('not a url'), false);
  assert.equal(isValidMediaUrl(''), false);
});

test('parseVideoSource detects YouTube, Vimeo, and native HTML5 video URLs', () => {
  const yt = parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'embed');
  assert.equal(yt.provider, 'YouTube');
  assert.equal(yt.embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');

  const ytShort = parseVideoSource('https://youtu.be/M7lc1UVf-VE');
  assert.equal(ytShort.kind, 'embed');
  assert.equal(ytShort.embedUrl, 'https://www.youtube.com/embed/M7lc1UVf-VE');

  const vimeo = parseVideoSource('https://vimeo.com/76979871');
  assert.equal(vimeo.kind, 'embed');
  assert.equal(vimeo.provider, 'Vimeo');
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/76979871');

  const mp4 = parseVideoSource('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
  assert.equal(mp4.kind, 'native');
  assert.equal(mp4.src, 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
});

test('normalizeMediaList and normalizeBlogRecord sanitize diverse formats', () => {
  assert.deepEqual(
    normalizeMediaList([' /media/a.svg ', { url: 'https://x.com/b.png', caption: ' Cap ' }, { url: '   ' }]),
    [
      { url: '/media/a.svg', caption: '' },
      { url: 'https://x.com/b.png', caption: 'Cap' },
    ]
  );

  const normalized = normalizeBlogRecord({
    id: 7,
    title: 'Sample',
    content: 'Body text',
    imageUrl: '/media/cover.svg',
    videoUrl: 'https://youtu.be/M7lc1UVf-VE',
  });
  assert.equal(normalized.author, 'Anonymous');
  assert.equal(normalized.category, 'General');
  assert.deepEqual(normalized.images, [{ url: '/media/cover.svg', caption: '' }]);
  assert.deepEqual(normalized.videos, [{ url: 'https://youtu.be/M7lc1UVf-VE', caption: '' }]);
});

test('validateBlogPayload rejects missing required fields, bad media URLs, and >1000 words', () => {
  assert.throws(
    () => validateBlogPayload({ title: '', author: 'Ada', content: 'Hello' }),
    BlogApiError
  );

  const tooLong = Array.from({ length: 1001 }, () => 'word').join(' ');
  assert.throws(
    () => validateBlogPayload({ title: 'Too Long', author: 'Ada', content: tooLong }),
    /1000-word limit/i
  );

  assert.throws(
    () =>
      validateBlogPayload({
        title: 'Bad Media',
        author: 'Ada',
        content: 'Valid content',
        images: [{ url: 'javascript:alert(1)' }],
      }),
    /Invalid image URL/i
  );

  const clean = validateBlogPayload({
    title: '  Clean Title ',
    author: ' Ada Lovelace ',
    category: ' Engineering ',
    content: '  Hello world!  ',
    images: [{ url: ' /media/a.svg ', caption: ' Cover ' }],
    videos: [],
  });
  assert.equal(clean.title, 'Clean Title');
  assert.equal(clean.author, 'Ada Lovelace');
  assert.equal(clean.category, 'Engineering');
  assert.equal(clean.images.length, 1);
});
