export const MAX_BLOG_WORDS = 1000;

/**
 * Count the number of whitespace-delimited words in a string.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  if (!text || typeof text !== 'string') {
    return 0;
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

/**
 * Trim text so it contains at most maxWords words while preserving existing spacing/newlines.
 * @param {string} text
 * @param {number} maxWords
 * @returns {string}
 */
export function trimToMaxWords(text, maxWords = MAX_BLOG_WORDS) {
  if (!text || typeof text !== 'string' || maxWords <= 0) {
    return '';
  }
  const tokens = text.match(/\S+|\s+/g) || [];
  let words = 0;
  const kept = [];

  for (const token of tokens) {
    if (/\S/.test(token)) {
      if (words >= maxWords) {
        break;
      }
      words += 1;
    }
    kept.push(token);
  }

  return kept.join('').trimEnd();
}

/**
 * Validate blog text content against the maximum allowed word count.
 * @param {string} text
 * @param {number} maxWords
 */
export function validateWordLimit(text, maxWords = MAX_BLOG_WORDS) {
  const count = countWords(text);
  const remaining = maxWords - count;
  const isOverLimit = count > maxWords;

  return {
    count,
    maxWords,
    remaining,
    isOverLimit,
    isValid: !isOverLimit,
    error: isOverLimit
      ? `Blog content exceeds the ${maxWords}-word limit (${count} / ${maxWords} words). Please remove ${count - maxWords} word${count - maxWords === 1 ? '' : 's'}.`
      : '',
  };
}

/**
 * Estimate reading time in minutes at ~200 words per minute.
 * @param {number} wordCount
 * @returns {number}
 */
export function estimateReadingTime(wordCount) {
  if (!wordCount || wordCount <= 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(wordCount / 200));
}
