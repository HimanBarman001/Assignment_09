import { useState } from 'react';
import { ExternalLink, Film, ImageOff } from 'lucide-react';
import { parseVideoSource } from '../utils/media.js';

export function ImageFigure({ url, caption, onZoom }) {
  const [hasError, setHasError] = useState(false);

  return (
    <figure className={`media-figure ${onZoom && !hasError ? 'clickable' : ''}`}>
      {hasError ? (
        <div className="media-fallback">
          <ImageOff size={28} />
          <strong>Image failed to load</strong>
          <span className="media-fallback-url">{url}</span>
        </div>
      ) : (
        <img
          src={url}
          alt={caption || 'Blog illustration'}
          loading="lazy"
          onClick={() => onZoom && onZoom({ url, caption })}
          onError={() => setHasError(true)}
        />
      )}
      {caption && <figcaption className="media-caption">{caption}</figcaption>}
    </figure>
  );
}

export function VideoPlayer({ url, caption }) {
  const [videoFailed, setVideoFailed] = useState(false);
  const parsed = parseVideoSource(url);

  return (
    <figure className="media-figure">
      {parsed.kind === 'embed' ? (
        <div className="video-wrapper">
          <iframe
            src={parsed.embedUrl}
            title={caption || `${parsed.provider} video player`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : parsed.kind === 'native' && !videoFailed ? (
        <div className="video-wrapper">
          <video
            src={parsed.src}
            controls
            preload="metadata"
            onError={() => setVideoFailed(true)}
          >
            Your browser does not support embedded video playback.
          </video>
        </div>
      ) : (
        <div className="media-fallback">
          <Film size={28} />
          <strong>
            {parsed.kind === 'invalid'
              ? 'Invalid video URL'
              : 'Inline playback unavailable for this video source'}
          </strong>
          <span className="media-fallback-url">{url}</span>
          {parsed.kind !== 'invalid' && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink size={14} />
              <span>Open Video Link</span>
            </a>
          )}
        </div>
      )}

      {(caption || parsed.kind !== 'invalid') && (
        <figcaption className="video-footer">
          <span>{caption || `${parsed.provider || 'Attached'} video`}</span>
          {!url.startsWith('data:') && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="external-link"
            >
              <span>Open source</span>
              <ExternalLink size={13} />
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
