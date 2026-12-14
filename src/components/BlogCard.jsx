import { useState } from 'react';
import { Eye, Film, Image as ImageIcon, Pencil, Trash2 } from 'lucide-react';
import { countWords, estimateReadingTime } from '../utils/wordCount.js';

function formatDate(isoString) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function BlogCard({ blog, onView, onEdit, onRequestDelete }) {
  const [thumbFailed, setThumbFailed] = useState(false);

  const wordCount = countWords(blog.content);
  const readMins = estimateReadingTime(wordCount);
  const firstImage = blog.images[0];
  const hasImages = blog.images.length > 0;
  const hasVideos = blog.videos.length > 0;

  return (
    <article className="blog-card">
      <div
        className="card-media-banner"
        onClick={() => onView(blog)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onView(blog);
          }
        }}
        aria-label={`Read ${blog.title}`}
      >
        {firstImage && !thumbFailed ? (
          <img
            src={firstImage.url}
            alt={firstImage.caption || blog.title}
            loading="lazy"
            onError={() => setThumbFailed(true)}
          />
        ) : hasVideos ? (
          <div className="card-video-cover">
            <Film size={34} />
            <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>
              {blog.videos.length} Embedded {blog.videos.length === 1 ? 'Video' : 'Videos'}
            </span>
          </div>
        ) : (
          <div className="card-text-cover">
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Editorial Note
            </span>
            <p className="card-text-quote">{blog.content}</p>
          </div>
        )}

        <span className="card-category-badge">{blog.category}</span>

        {(hasImages || hasVideos) && (
          <div className="card-media-badges">
            {hasImages && (
              <span className="media-count-pill">
                <ImageIcon size={12} />
                {blog.images.length}
              </span>
            )}
            {hasVideos && (
              <span className="media-count-pill">
                <Film size={12} />
                {blog.videos.length}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="card-body">
        <div className="card-meta-top">
          <span>
            {formatDate(blog.createdAt)} · {readMins} min read
          </span>
          <span className="card-word-chip">{wordCount} words</span>
        </div>

        <h2 className="card-title">
          <button type="button" className="card-title-btn" onClick={() => onView(blog)}>
            {blog.title}
          </button>
        </h2>

        <p className="card-excerpt">{blog.content}</p>
      </div>

      <div className="card-footer">
        <span className="card-author" title={blog.author}>
          By {blog.author}
        </span>
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onView(blog)}
            title="View blog"
            aria-label={`View ${blog.title}`}
          >
            <Eye size={15} />
            <span>View</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(blog)}
            title="Edit blog"
            aria-label={`Edit ${blog.title}`}
          >
            <Pencil size={15} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            onClick={() => onRequestDelete(blog)}
            title="Delete blog"
            aria-label={`Delete ${blog.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
