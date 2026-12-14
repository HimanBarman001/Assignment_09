import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import { isValidMediaUrl, normalizeMediaList } from '../utils/media.js';
import { MAX_BLOG_WORDS, trimToMaxWords, validateWordLimit } from '../utils/wordCount.js';
import { VideoPlayer } from './MediaWidgets.jsx';

const CATEGORY_OPTIONS = [
  'General',
  'Technology',
  'Design',
  'Engineering',
  'Travel',
  'Lifestyle',
  'Culture',
];

const MAX_IMAGE_UPLOAD_BYTES = 1.5 * 1024 * 1024;
const MAX_VIDEO_UPLOAD_BYTES = 4 * 1024 * 1024;

function toEditableRows(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return [{ url: '', caption: '' }];
  }
  return items.map((item) => ({
    url: item.url || '',
    caption: item.caption || '',
  }));
}

export function BlogForm({ initialBlog, onCancel, onSubmit }) {
  const isEditing = Boolean(initialBlog);

  const [title, setTitle] = useState(initialBlog?.title || '');
  const [author, setAuthor] = useState(initialBlog?.author || '');
  const [category, setCategory] = useState(initialBlog?.category || 'General');
  const [content, setContent] = useState(initialBlog?.content || '');
  const [images, setImages] = useState(() => toEditableRows(initialBlog?.images));
  const [videos, setVideos] = useState(() => toEditableRows(initialBlog?.videos));
  const [mediaNotice, setMediaNotice] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const wordStats = validateWordLimit(content, MAX_BLOG_WORDS);
  const progressPct = Math.min(100, (wordStats.count / MAX_BLOG_WORDS) * 100);
  const counterTone = wordStats.isOverLimit
    ? 'over-limit'
    : wordStats.count >= MAX_BLOG_WORDS * 0.85
      ? 'near-limit'
      : '';

  const updateMediaRow = (setter, index, field, value) => {
    setMediaNotice('');
    setter((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addMediaRow = (setter) => {
    setter((prev) => [...prev, { url: '', caption: '' }]);
  };

  const removeMediaRow = (setter, index) => {
    setter((prev) => {
      if (prev.length === 1) {
        return [{ url: '', caption: '' }];
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleFileUpload = (event, { kind, setter, maxBytes, label }) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    if (file.size > maxBytes) {
      const maxMb = (maxBytes / (1024 * 1024)).toFixed(1);
      setMediaNotice(`${label} file "${file.name}" exceeds the ${maxMb} MB inline upload limit. Use a URL instead.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        return;
      }
      setMediaNotice('');
      setter((prev) => {
        const emptyIdx = prev.findIndex((row) => !row.url.trim());
        const newItem = { url: dataUrl, caption: file.name.replace(/\.[^.]+$/, '') };
        if (emptyIdx !== -1) {
          return prev.map((row, idx) => (idx === emptyIdx ? newItem : row));
        }
        return [...prev, newItem];
      });
    };
    reader.onerror = () => {
      setMediaNotice(`Failed to read ${kind} file "${file.name}".`);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!title.trim()) {
      setSubmitError('Please enter a blog title.');
      return;
    }
    if (!author.trim()) {
      setSubmitError('Please enter an author name.');
      return;
    }
    if (!content.trim()) {
      setSubmitError('Please write some blog content before publishing.');
      return;
    }
    if (wordStats.isOverLimit) {
      setSubmitError(wordStats.error);
      return;
    }

    const cleanImages = normalizeMediaList(images);
    const cleanVideos = normalizeMediaList(videos);

    for (const img of cleanImages) {
      if (!isValidMediaUrl(img.url)) {
        setSubmitError(`Invalid image URL: "${img.url}". Use http(s)://, /media/..., or upload a file.`);
        return;
      }
    }
    for (const vid of cleanVideos) {
      if (!isValidMediaUrl(vid.url)) {
        setSubmitError(`Invalid video URL: "${vid.url}". Use YouTube, Vimeo, http(s)://, or upload a file.`);
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        author: author.trim(),
        category: category.trim() || 'General',
        content: content.trim(),
        images: cleanImages,
        videos: cleanVideos,
        createdAt: initialBlog?.createdAt,
      });
    } catch (err) {
      setSubmitError(err?.message || 'Failed to save blog post.');
    } finally {
      setIsSaving(false);
    }
  };

  const categoryChoices = CATEGORY_OPTIONS.includes(category)
    ? CATEGORY_OPTIONS
    : [category, ...CATEGORY_OPTIONS];

  return (
    <div className="editor-container">
      <div className="editor-card">
        <div className="editor-header">
          <div>
            <h1>{isEditing ? 'Edit Blog Post' : 'Create New Blog Post'}</h1>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSaving}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label className="field-label" htmlFor="blog-title">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="blog-title"
              type="text"
              className="text-input"
              placeholder="e.g., Designing Calm Digital Spaces"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <label className="field-label" htmlFor="blog-author">
                Author <span className="required-mark">*</span>
              </label>
              <input
                id="blog-author"
                type="text"
                className="text-input"
                placeholder="e.g., Maya Lin"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label" htmlFor="blog-category">
                Category
              </label>
              <select
                id="blog-category"
                className="text-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categoryChoices.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="blog-content">
                Blog Content (Max {MAX_BLOG_WORDS} words) <span className="required-mark">*</span>
              </label>
              <span className={`word-badge ${counterTone}`}>
                {wordStats.count} / {MAX_BLOG_WORDS} words
              </span>
            </div>

            <textarea
              id="blog-content"
              className={`text-area ${wordStats.isOverLimit ? 'has-error' : ''}`}
              placeholder="Write your article text here (up to 1000 words)..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />

            <div className="word-counter-bar">
              <div className="progress-track" aria-hidden="true">
                <div
                  className={`progress-fill ${counterTone}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="word-counter-meta">
                <span style={{ color: wordStats.isOverLimit ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {wordStats.isOverLimit
                    ? `Over limit by ${Math.abs(wordStats.remaining)} word${Math.abs(wordStats.remaining) === 1 ? '' : 's'}`
                    : `${wordStats.remaining} words remaining`}
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  Separate paragraphs with a blank line
                </span>
              </div>

              {wordStats.isOverLimit && (
                <div className="inline-error" role="alert">
                  <span className="inline-error-msg">
                    <AlertTriangle size={16} />
                    <span>{wordStats.error}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setContent((prev) => trimToMaxWords(prev, MAX_BLOG_WORDS))}
                  >
                    <Scissors size={14} />
                    <span>Trim to {MAX_BLOG_WORDS} words</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Images Section */}
          <div className="media-builder-box">
            <div className="media-builder-head">
              <span className="media-builder-title">
                <ImageIcon size={17} />
                <span>Images (Optional)</span>
              </span>
              <div className="media-builder-actions">
                <label className="upload-label">
                  <Upload size={14} />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="upload-input-hidden"
                    onChange={(e) =>
                      handleFileUpload(e, {
                        kind: 'image',
                        setter: setImages,
                        maxBytes: MAX_IMAGE_UPLOAD_BYTES,
                        label: 'Image',
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addMediaRow(setImages)}
                >
                  <Plus size={14} />
                  <span>Add Image URL</span>
                </button>
              </div>
            </div>

            {images.map((row, idx) => {
              const trimmedUrl = row.url.trim();
              const validPreview = trimmedUrl && isValidMediaUrl(trimmedUrl);
              const categoryChoices = CATEGORY_OPTIONS.includes(category)
    ? CATEGORY_OPTIONS
    : [category, ...CATEGORY_OPTIONS];

  return (
                <div key={idx} className="media-row-card">
                  <div className="media-row-inputs">
                    <input
                      type="url"
                      className="text-input"
                      placeholder="Image URL (https://... or /media/...)"
                      aria-label={`Image ${idx + 1} URL`}
                      value={row.url}
                      onChange={(e) => updateMediaRow(setImages, idx, 'url', e.target.value)}
                    />
                    <input
                      type="text"
                      className="text-input"
                      placeholder="Caption (optional)"
                      aria-label={`Image ${idx + 1} caption`}
                      value={row.caption}
                      onChange={(e) => updateMediaRow(setImages, idx, 'caption', e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => removeMediaRow(setImages, idx)}
                      aria-label={`Remove image ${idx + 1}`}
                      title="Remove image"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {validPreview && (
                    <div className="media-preview-strip">
                      <img src={trimmedUrl} alt={row.caption || 'Preview'} className="media-thumb" />
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Preview ready
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Videos Section */}
          <div className="media-builder-box">
            <div className="media-builder-head">
              <span className="media-builder-title">
                <Film size={17} />
                <span>Videos (Optional — YouTube, Vimeo, or MP4/WebM)</span>
              </span>
              <div className="media-builder-actions">
                <label className="upload-label">
                  <Upload size={14} />
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/*"
                    className="upload-input-hidden"
                    onChange={(e) =>
                      handleFileUpload(e, {
                        kind: 'video',
                        setter: setVideos,
                        maxBytes: MAX_VIDEO_UPLOAD_BYTES,
                        label: 'Video',
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addMediaRow(setVideos)}
                >
                  <Plus size={14} />
                  <span>Add Video URL</span>
                </button>
              </div>
            </div>

            {videos.map((row, idx) => {
              const trimmedUrl = row.url.trim();
              const validPreview = trimmedUrl && isValidMediaUrl(trimmedUrl);
              const categoryChoices = CATEGORY_OPTIONS.includes(category)
    ? CATEGORY_OPTIONS
    : [category, ...CATEGORY_OPTIONS];

  return (
                <div key={idx} className="media-row-card">
                  <div className="media-row-inputs">
                    <input
                      type="url"
                      className="text-input"
                      placeholder="Video URL (YouTube, Vimeo, or .mp4/.webm)"
                      aria-label={`Video ${idx + 1} URL`}
                      value={row.url}
                      onChange={(e) => updateMediaRow(setVideos, idx, 'url', e.target.value)}
                    />
                    <input
                      type="text"
                      className="text-input"
                      placeholder="Caption (optional)"
                      aria-label={`Video ${idx + 1} caption`}
                      value={row.caption}
                      onChange={(e) => updateMediaRow(setVideos, idx, 'caption', e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => removeMediaRow(setVideos, idx)}
                      aria-label={`Remove video ${idx + 1}`}
                      title="Remove video"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {validPreview && (
                    <div style={{ maxWidth: 420 }}>
                      <VideoPlayer url={trimmedUrl} caption={row.caption} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {mediaNotice && (
            <div className="inline-error" role="alert">
              <span className="inline-error-msg">
                <AlertTriangle size={16} />
                <span>{mediaNotice}</span>
              </span>
            </div>
          )}

          {submitError && (
            <div className="inline-error" role="alert">
              <span className="inline-error-msg">
                <AlertTriangle size={16} />
                <span>{submitError}</span>
              </span>
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving || wordStats.isOverLimit}
            >
              {isSaving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
              <span>
                {isSaving
                  ? 'Saving...'
                  : isEditing
                    ? 'Update Blog'
                    : 'Publish Blog'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
