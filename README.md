# DevVault

> **"Everything you learn. Everything you build. One place."**

DevVault is a full-stack MERN personal developer workspace and knowledge management platform. It combines an IDE-inspired dark-first interface with structured tools to store, organize, search, and retrieve code snippets, Markdown technical notes, API references, and custom collections.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router DOM, Axios, Context API, Monaco Editor (`@monaco-editor/react`), React Markdown (`react-markdown` + `remark-gfm`), Lucide Icons, CSS3
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, `helmet`, `cors`

---

## Project Structure

```text
AWT_PROJECT/
├── .env.example
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── src/
│   │   ├── app.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   └── tests/
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        ├── styles/
        └── utils/
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v18+` (verified on `v22.14.0`)
- npm `v9+`
- A MongoDB Atlas cluster connection string

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` and set:
- `MONGODB_URI` — your MongoDB Atlas connection string
- `JWT_SECRET` — a long random secret string
- `CLIENT_URL` — frontend URL (default `http://localhost:5173`)

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
```
Edit `frontend/.env` if your backend runs on a non-default URL:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running the Application

Start the backend API server (from `backend/`):
```bash
npm run dev
```

Start the frontend development server (from `frontend/`):
```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

---

## Testing Instructions

### Backend Unit & Integration Tests
Uses Node's built-in test runner (`node --test`). When `MONGODB_URI` is configured in `backend/.env`, it executes the full live MongoDB Atlas integration suite (auth, ownership isolation, CRUD across all resources, collections, dashboard, and global search) and cleans up its test records automatically.

```bash
cd backend
npm test
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

---

## API Documentation

All private endpoints require `Authorization: Bearer <token>`.

### Health
- `GET /api/health` — Returns service and MongoDB connection status.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`).
- `POST /api/auth/login` — Authenticate and receive a JWT (`email`, `password`).
- `POST /api/auth/logout` — Log out current session (protected).
- `GET /api/auth/me` — Get current authenticated user profile (protected).
- `PUT /api/auth/profile` — Update `name`, `bio`, and `preferences.theme` (`dark` | `midnight` | `light`) (protected).
- `PUT /api/auth/password` — Change password (`currentPassword`, `newPassword`) (protected).

### Code Vault (`/api/snippets`)
- `GET /api/snippets` — List user snippets (query params: `search`, `language`, `category`, `tag`).
- `GET /api/snippets/:id` — Get a snippet and update `lastAccessedAt`.
- `POST /api/snippets` — Create a snippet (`title`, `language`, `code`, optional `description`, `category`, `tags`).
- `PUT /api/snippets/:id` — Update a snippet.
- `DELETE /api/snippets/:id` — Delete a snippet and remove it from collections.

### Knowledge Base (`/api/notes`)
- `GET /api/notes` — List user notes (query params: `search`, `category`, `tag`).
- `GET /api/notes/:id` — Get a note and update `lastAccessedAt`.
- `POST /api/notes` — Create a note (`title`, `content`, optional `category`, `tags`).
- `PUT /api/notes/:id` — Update a note.
- `DELETE /api/notes/:id` — Delete a note and remove it from collections.

### API Library (`/api/apis`)
- `GET /api/apis` — List user API references (query params: `search`, `method`, `authType`).
- `GET /api/apis/:id` — Get an API reference and update `lastAccessedAt`.
- `POST /api/apis` — Create an API reference (`name`, `baseUrl`, `endpoint`, `method`, `authType`, `headers`, `exampleRequest`, `exampleResponse`, `tags`).
- `PUT /api/apis/:id` — Update an API reference.
- `DELETE /api/apis/:id` — Delete an API reference and remove it from collections.

### Collections (`/api/collections`)
- `GET /api/collections` — List user collections with resource counts.
- `GET /api/collections/:id` — Get a collection with populated `snippets`, `notes`, and `apiReferences`.
- `POST /api/collections` — Create a collection (`name`, `description`, `color`).
- `PUT /api/collections/:id` — Update collection details.
- `DELETE /api/collections/:id` — Delete a collection.
- `POST /api/collections/:id/resources` — Add a resource (`{ resourceType: "snippet" | "note" | "api", resourceId }`).
- `DELETE /api/collections/:id/resources/:resourceType/:resourceId` — Remove a resource from the collection.

### Dashboard & Global Search
- `GET /api/dashboard` — Resource counts, recently accessed items, and recent activity feed.
- `GET /api/search?q=<query>` — Categorized search across snippets, notes, and API references.

---

## Security Highlights
- Passwords hashed with `bcrypt` (12 salt rounds) and excluded from all API JSON responses.
- JWT authentication with `protect` middleware on all private routes.
- Strict per-user ownership checks (`{ _id, user: req.user._id }`) on every read, update, and delete operation.
- Request validation via `express-validator` and HTTP security headers via `helmet`.
- Secrets stored exclusively in `backend/.env` and never exposed to the frontend.
