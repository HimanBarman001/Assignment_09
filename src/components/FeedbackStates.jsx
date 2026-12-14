import { AlertTriangle, BookOpen, Loader2, Plus, RefreshCw, SearchX, Trash2, X } from 'lucide-react';

export function LoadingState({ message = 'Loading blog posts...' }) {
  return (
    <div role="status" aria-live="polite">
      <div className="loading-header">
        <Loader2 size={20} className="spin" />
        <span>{message}</span>
      </div>
      <div className="blog-grid" aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <div key={item} className="skeleton-card">
            <div className="skeleton-block" style={{ height: 190 }} />
            <div style={{ padding: '18px 20px', display: 'grid', gap: 10 }}>
              <div className="skeleton-block" style={{ height: 14, width: '40%', borderRadius: 6 }} />
              <div className="skeleton-block" style={{ height: 22, width: '85%', borderRadius: 6 }} />
              <div className="skeleton-block" style={{ height: 14, width: '100%', borderRadius: 6 }} />
              <div className="skeleton-block" style={{ height: 14, width: '75%', borderRadius: 6 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-panel error" role="alert">
      <div className="state-icon">
        <AlertTriangle size={26} />
      </div>
      <h2 className="state-title">Unable to Load Blog Posts</h2>
      <p className="state-desc">{message}</p>
      <code className="state-hint">npm run server (JSON Server on port 3001)</code>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          <RefreshCw size={16} />
          <span>Retry Request</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({ searchQuery, onClearSearch, onCreateBlog }) {
  const isSearch = Boolean(searchQuery && searchQuery.trim());

  if (isSearch) {
    return (
      <div className="state-panel">
        <div className="state-icon">
          <SearchX size={26} />
        </div>
        <h2 className="state-title">No matching blogs found</h2>
        <p className="state-desc">
          No blog posts matched the keyword <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>. Try
          another term or clear your search filter.
        </p>
        <button type="button" className="btn btn-secondary" onClick={onClearSearch}>
          <X size={16} />
          <span>Clear Search</span>
        </button>
      </div>
    );
  }

  return (
    <div className="state-panel">
      <div className="state-icon">
        <BookOpen size={26} />
      </div>
      <h2 className="state-title">No blogs available yet</h2>
      <p className="state-desc">
        There are currently no blog posts stored in the database. Create your first post with rich
        text, images, and videos.
      </p>
      <button type="button" className="btn btn-primary" onClick={onCreateBlog}>
        <Plus size={17} />
        <span>Create First Blog</span>
      </button>
    </div>
  );
}

export function DeleteConfirmModal({ blog, isDeleting, errorMessage, onCancel, onConfirm }) {
  if (!blog) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
      <div className="modal-dialog">
        <h2 id="delete-modal-title">Delete Blog Post?</h2>
        <p>
          Are you sure you want to permanently delete{' '}
          <strong>&ldquo;{blog.title}&rdquo;</strong>? This action cannot be undone.
        </p>
        {errorMessage && (
          <div className="inline-error" style={{ marginBottom: 16 }} role="alert">
            <span className="inline-error-msg">
              <AlertTriangle size={16} />
              <span>{errorMessage}</span>
            </span>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
            <span>{isDeleting ? 'Deleting...' : 'Delete Blog'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageLightbox({ image, onClose }) {
  if (!image) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onClick={onClose}
    >
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lightbox-close"
          onClick={onClose}
          aria-label="Close image preview"
        >
          <X size={18} />
        </button>
        <img src={image.url} alt={image.caption || 'Expanded blog image'} />
        {image.caption && <div className="lightbox-caption">{image.caption}</div>}
      </div>
    </div>
  );
}
