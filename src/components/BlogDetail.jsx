import {
  ArrowLeft,
  Calendar,
  Clock,
  FileText,
  Film,
  Image as ImageIcon,
  Pencil,
  Trash2,
  User,
} from 'lucide-react';
import { countWords, estimateReadingTime, MAX_BLOG_WORDS } from '../utils/wordCount.js';
import { ImageFigure, VideoPlayer } from './MediaWidgets.jsx';

function formatFullDate(isoString) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function BlogDetail({ blog, onBack, onEdit, onRequestDelete, onZoomImage }) {
  const wordCount = countWords(blog.content);
  const readMins = estimateReadingTime(wordCount);
  const paragraphs = blog.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const heroImage = blog.images[0];
  const extraImages = blog.images.slice(1);

  return (
    <div className="detail-container">
      <div className="detail-topbar">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to All Blogs</span>
        </button>

        <div className="detail-action-group">
          <button type="button" className="btn btn-secondary" onClick={() => onEdit(blog)}>
            <Pencil size={15} />
            <span>Edit Blog</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onRequestDelete(blog)}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <article className="article-card">
        <span className="article-category">{blog.category}</span>
        <h1 className="article-title">{blog.title}</h1>

        <div className="article-byline">
          <span className="byline-item">
            <User size={15} />
            <strong>{blog.author}</strong>
          </span>
          <span className="byline-item">
            <Calendar size={15} />
            <span>Published {formatFullDate(blog.createdAt)}</span>
          </span>
          <span className="byline-item">
            <Clock size={15} />
            <span>{readMins} min read</span>
          </span>
          <span className="byline-item">
            <FileText size={15} />
            <span>
              {wordCount} / {MAX_BLOG_WORDS} words
            </span>
          </span>
        </div>

        {heroImage && (
          <div className="article-hero-wrap">
            <ImageFigure
              url={heroImage.url}
              caption={heroImage.caption}
              onZoom={onZoomImage}
            />
          </div>
        )}

        <div className="article-body">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {extraImages.length > 0 && (
          <section className="article-media-section" aria-label="Image Gallery">
            <h2 className="section-heading">
              <ImageIcon size={20} />
              <span>Image Gallery ({extraImages.length})</span>
            </h2>
            <div className="gallery-grid">
              {extraImages.map((img, idx) => (
                <ImageFigure
                  key={`${img.url}-${idx}`}
                  url={img.url}
                  caption={img.caption}
                  onZoom={onZoomImage}
                />
              ))}
            </div>
          </section>
        )}

        {blog.videos.length > 0 && (
          <section className="article-media-section" aria-label="Attached Videos">
            <h2 className="section-heading">
              <Film size={20} />
              <span>Videos ({blog.videos.length})</span>
            </h2>
            <div className="videos-stack">
              {blog.videos.map((vid, idx) => (
                <VideoPlayer key={`${vid.url}-${idx}`} url={vid.url} caption={vid.caption} />
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
