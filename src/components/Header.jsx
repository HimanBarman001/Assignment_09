import { BookOpen, Plus, RefreshCw, Search, X } from 'lucide-react';

export function Header({
  searchQuery,
  onSearchChange,
  onClearSearch,
  onNavigateHome,
  onStartCreate,
  onRefresh,
  isLoading,
}) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={onNavigateHome}
          title="Return to all blogs"
        >
          <span className="brand-mark" aria-hidden="true">
            <BookOpen size={20} />
          </span>
          <span className="brand-text">
            <span className="brand-title">Chronicle</span>
            <span className="brand-subtitle">Editorial Blog Studio</span>
          </span>
        </button>

        <form
          className="search-form"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
        >
          <div className="search-input-wrap">
            <Search size={17} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              placeholder="Search blogs by keyword..."
              aria-label="Search blogs by keyword"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={onClearSearch}
                aria-label="Clear search"
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </form>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefresh}
            disabled={isLoading}
            title="Reload blogs from JSON Server"
            aria-label="Refresh blogs"
          >
            <RefreshCw size={16} className={isLoading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={onStartCreate}>
            <Plus size={17} />
            <span>Add Blog</span>
          </button>
        </div>
      </div>
    </header>
  );
}
