# Chronicle — Blog Application (React + JSON Server CRUD)

A full-featured React.js Blog Application supporting **Create, Read, Update, and Delete (CRUD)** operations backed by **JSON Server** (`db.json`).

## Features

- **Add Blog (`POST /blogs`)**: Create posts with title, author, category, text content, multiple images (URL or local file upload), and multiple videos (YouTube, Vimeo, direct `.mp4`/`.webm` URLs, or local upload).
- **View Blog (`GET /blogs`, `GET /blogs/:id`)**: Browse responsive blog cards and open full-article reader view with formatted paragraphs, lightbox image gallery, and embedded/HTML5 video players.
- **Edit Blog (`PUT /blogs/:id`)**: Update any existing post's text, metadata, images, and videos.
- **Delete Blog (`DELETE /blogs/:id`)**: Remove posts safely via confirmation dialog.
- **Keyword Search (`GET /blogs?q=keyword`)**: Real-time debounced keyword search across blog posts with one-click clear.
- **1,000-Word Content Limit**: Live word counter, progress bar, validation blocking submissions above 1,000 words, one-click trim helper, and service-layer enforcement.
- **Status & Error Handling**:
  - Loading indicator and skeleton cards while fetching data.
  - Clear API error message with a Retry action when JSON Server is unreachable or returns an error.
  - Helpful empty-state messages when no blogs exist or when a search keyword yields no matches.

## Getting Started

1. **Install dependencies** (already installed if present):
   ```bash
   npm install
   ```

2. **Start both JSON Server (port `3001`) and React Vite dev server (port `5173`)**:
   ```bash
   npm start
   ```
   Or run them in separate terminals:
   ```bash
   npm run server   # Starts json-server --watch db.json --port 3001
   npm run dev      # Starts Vite dev server on http://localhost:5173
   ```

3. **Run unit tests**:
   ```bash
   npm test
   ```

4. **Production build check**:
   ```bash
   npm run build
   ```

## Data Store (`db.json`)

JSON Server manages the `blogs` collection in `db.json`. Each blog object stores:
- `id`
- `title`
- `author`
- `category`
- `content` (enforced <= 1000 words)
- `images` (`[{ url, caption }]`)
- `videos` (`[{ url, caption }]`)
- `createdAt` / `updatedAt`
