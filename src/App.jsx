import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Search } from 'lucide-react';
import {
  createBlog,
  deleteBlog,
  fetchBlogById,
  fetchBlogs,
  updateBlog,
} from './services/blogApi.js';
import { Header } from './components/Header.jsx';
import { BlogCard } from './components/BlogCard.jsx';
import { BlogDetail } from './components/BlogDetail.jsx';
import { BlogForm } from './components/BlogForm.jsx';
import {
  DeleteConfirmModal,
  EmptyState,
  ErrorState,
  ImageLightbox,
  LoadingState,
} from './components/FeedbackStates.jsx';

export default function App() {
  const [blogs, setBlogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'view' | 'create' | 'edit'
  const [activeBlog, setActiveBlog] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [editReturnView, setEditReturnView] = useState('list');

  const [blogToDelete, setBlogToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [lightboxImage, setLightboxImage] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Debounce keyword search so typing feels responsive without excessive requests
  useEffect(() => {
    if (searchQuery === '') {
      setDebouncedQuery('');
      return undefined;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadBlogs = useCallback(async (query = debouncedQuery, signal) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const items = await fetchBlogs({ query, signal });
      setBlogs(items);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return;
      }
      setErrorMessage(err?.message || 'Failed to load blogs from the API.');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, [debouncedQuery]);

  useEffect(() => {
    const controller = new AbortController();
    loadBlogs(debouncedQuery, controller.signal);
    return () => controller.abort();
  }, [debouncedQuery, loadBlogs]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
        if (!isDeleting) {
          setBlogToDelete(null);
          setDeleteError('');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDeleting]);

  const handleOpenView = async (blog) => {
    setViewMode('view');
    setActiveBlog(blog);
    setDetailError('');
    setIsDetailLoading(true);
    try {
      const fresh = await fetchBlogById(blog.id);
      setActiveBlog(fresh);
    } catch (err) {
      setDetailError(err?.message || 'Unable to load the latest blog details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleStartCreate = () => {
    setActiveBlog(null);
    setViewMode('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartEdit = (blog, fromView = 'list') => {
    setActiveBlog(blog);
    setEditReturnView(fromView);
    setViewMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateSubmit = async (payload) => {
    await createBlog(payload);
    await loadBlogs(debouncedQuery);
    setViewMode('list');
    showToast('Blog post published successfully.');
  };

  const handleUpdateSubmit = async (payload) => {
    const updated = await updateBlog(activeBlog.id, payload);
    setActiveBlog(updated);
    setBlogs((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setViewMode(editReturnView === 'view' ? 'view' : 'list');
    showToast('Blog post updated successfully.');
  };

  const handleConfirmDelete = async () => {
    if (!blogToDelete) {
      return;
    }
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteBlog(blogToDelete.id);
      setBlogs((prev) => prev.filter((item) => item.id !== blogToDelete.id));
      if (activeBlog && activeBlog.id === blogToDelete.id) {
        setActiveBlog(null);
        setViewMode('list');
      }
      setBlogToDelete(null);
      showToast('Blog post deleted.');
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete blog post.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (viewMode !== 'list') {
      setViewMode('list');
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
  };

  return (
    <div className="app-shell">
      <Header
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        onNavigateHome={() => setViewMode('list')}
        onStartCreate={handleStartCreate}
        onRefresh={() => loadBlogs(debouncedQuery)}
        isLoading={isLoading}
      />

      <main className="main-content">
        <div className="container">
          {viewMode === 'list' && (
            <>
              <div className="toolbar-row">
                <div className="toolbar-heading-group">
                  <h1>{debouncedQuery.trim() ? 'Search Results' : 'Latest Stories'}</h1>
                  <p className="toolbar-subtitle">
                    {debouncedQuery.trim()
                      ? `Showing blog posts matching "${debouncedQuery.trim()}"`
                      : 'Create, read, update, and explore multimedia blog posts up to 1,000 words.'}
                  </p>
                </div>

                <div className="toolbar-meta">
                  {searchQuery !== debouncedQuery && (
                    <span className="status-pill searching">
                      <Loader2 size={14} className="spin" />
                      <span>Searching...</span>
                    </span>
                  )}
                  {debouncedQuery.trim() && (
                    <span className="status-pill searching">
                      <Search size={14} />
                      <span>Keyword: {debouncedQuery.trim()}</span>
                    </span>
                  )}
                  {!isLoading && !errorMessage && (
                    <span className="status-pill">
                      {blogs.length} {blogs.length === 1 ? 'post' : 'posts'}
                    </span>
                  )}
                </div>
              </div>

              {isLoading ? (
                <LoadingState
                  message={
                    debouncedQuery.trim()
                      ? `Searching blogs for "${debouncedQuery.trim()}"...`
                      : 'Loading blog posts...'
                  }
                />
              ) : errorMessage ? (
                <ErrorState message={errorMessage} onRetry={() => loadBlogs(debouncedQuery)} />
              ) : blogs.length === 0 ? (
                <EmptyState
                  searchQuery={debouncedQuery}
                  onClearSearch={handleClearSearch}
                  onCreateBlog={handleStartCreate}
                />
              ) : (
                <section className="blog-grid" aria-label="Blog posts">
                  {blogs.map((blog) => (
                    <BlogCard
                      key={blog.id}
                      blog={blog}
                      onView={handleOpenView}
                      onEdit={(b) => handleStartEdit(b, 'list')}
                      onRequestDelete={(b) => {
                        setDeleteError('');
                        setBlogToDelete(b);
                      }}
                    />
                  ))}
                </section>
              )}
            </>
          )}

          {viewMode === 'view' && activeBlog && (
            <>
              {isDetailLoading && (
                <div className="loading-header" style={{ marginBottom: 16 }}>
                  <Loader2 size={16} className="spin" />
                  <span>Syncing latest post details...</span>
                </div>
              )}
              {detailError && (
                <div className="inline-error" style={{ maxWidth: 860, margin: '0 auto 18px' }} role="alert">
                  <span className="inline-error-msg">
                    <AlertCircle size={16} />
                    <span>{detailError}</span>
                  </span>
                </div>
              )}
              <BlogDetail
                blog={activeBlog}
                onBack={() => setViewMode('list')}
                onEdit={(b) => handleStartEdit(b, 'view')}
                onRequestDelete={(b) => {
                  setDeleteError('');
                  setBlogToDelete(b);
                }}
                onZoomImage={setLightboxImage}
              />
            </>
          )}

          {viewMode === 'create' && (
            <BlogForm
              key="create-new"
              initialBlog={null}
              onCancel={() => setViewMode('list')}
              onSubmit={handleCreateSubmit}
            />
          )}

          {viewMode === 'edit' && activeBlog && (
            <BlogForm
              key={activeBlog.id}
              initialBlog={activeBlog}
              onCancel={() => setViewMode(editReturnView === 'view' ? 'view' : 'list')}
              onSubmit={handleUpdateSubmit}
            />
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container">
          Chronicle Blog Application · React + JSON Server REST API · 1,000-word content limit
        </div>
      </footer>

      <DeleteConfirmModal
        blog={blogToDelete}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          setBlogToDelete(null);
          setDeleteError('');
        }}
        onConfirm={handleConfirmDelete}
      />

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />

      {toast && (
        <div className={`toast-banner ${toast.tone}`} role="status" aria-live="polite">
          {toast.tone === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
