# 🎵 SoundCloud API Clone

A production-ready RESTful API backend that replicates core SoundCloud features — user authentication, song management, favorites, and public discovery. Built with **Node.js**, **Express**, and **MongoDB**.

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express 5 |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) |
| File Uploads | Multer |
| Password Hashing | bcryptjs |
| Security | cors, express-rate-limit |
| Config | dotenv |

---

## 📁 Project Structure

```
SoundCloud/
├── app.js                  # Entry point — wires middleware, routes, DB
├── config/
│   └── db.js               # MongoDB connection
├── controllers/
│   ├── authController.js   # Register & Login logic
│   ├── songController.js   # Song CRUD, views, top songs
│   └── userController.js   # Profile, favorites, account management
├── middleware/
│   ├── auth.js             # JWT auth (strict + optional)
│   ├── errorHandler.js     # Centralized error handler
│   └── upload.js           # Multer config (avatars, songs, icons)
├── models/
│   ├── song.js             # Song schema
│   └── user.js             # User schema (with password hashing)
├── routes/
│   ├── authRoutes.js       # /api/auth
│   ├── songRoutes.js       # /api/songs
│   └── userRoutes.js       # /api/users
├── uploads/                # Local file storage (gitignored)
│   ├── avatars/
│   ├── songs/
│   └── icons/
├── .env                    # Environment variables (gitignored)
├── .gitignore
└── package.json
```

---

## ⚙️ Getting Started

### Prerequisites

- Node.js ≥ 18
- MongoDB running locally (or a MongoDB Atlas URI)

### Installation

```bash
# Clone the repository
git clone https://github.com/HelmyIsMad/SoundCloud-API-Replicate.git
cd SoundCloud-API-Replicate

# Install dependencies
npm install

# Create your environment file
cp .env.example .env
```

### Environment Variables

Create a `.env` file in the project root with the following variables:

```env
PORT=3000
JWT_SECRET=your_super_secret_key_here
MONGO_URI=mongodb://localhost:27017/soundcloud
CLIENT_URL=http://localhost:5173
```

| Variable | Description |
|---|---|
| `PORT` | Port the server will listen on |
| `JWT_SECRET` | Secret key used to sign JWTs |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_URL` | Allowed CORS origin (your frontend URL) |

### Running the Server

```bash
node app.js
```

The API will be available at `http://localhost:3000`.

---

## 🔐 Authentication

The API uses **stateless JWT authentication**. Tokens are issued on login/register and expire in **1 hour**.

Include the token in the `Authorization` header of all authenticated requests:

```
Authorization: Bearer <your_token_here>
```

---

## 📡 API Reference

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ❌ | Register a new user (supports avatar upload) |
| `POST` | `/api/auth/login` | ❌ | Login and receive a JWT |

#### Register

- **Body:** `multipart/form-data`
- **Fields:** `username`, `email`, `password`, `avatar` *(file, optional)*

```json
// Response 201
{
  "message": "User registered successfully",
  "token": "eyJhbGci...",
  "user": {
    "id": "60d5ec...",
    "username": "dj_pro",
    "email": "dj@soundcloud.com",
    "avatarPath": "uploads/avatars/avatar-xxx.jpg"
  }
}
```

#### Login

- **Body:** `application/json`

```json
// Request
{ "email": "dj@soundcloud.com", "password": "mypassword123" }

// Response 200
{
  "message": "Login successful",
  "token": "eyJhbGci...",
  "user": { "id": "60d5ec...", "username": "dj_pro", "email": "dj@soundcloud.com" }
}
```

---

### Songs — `/api/songs`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/songs` | ✅ | Upload a new song |
| `PUT` | `/api/songs/:id` | ✅ | Edit song title / icon (creator only) |
| `DELETE` | `/api/songs/:id` | ✅ | Delete song + files (creator only) |
| `GET` | `/api/songs/top` | ❌ | Get top 10 most-viewed songs |
| `GET` | `/api/songs/:id` | ❌ | Get song by ID (increments view count) |

#### Upload a Song

- **Body:** `multipart/form-data`
- **Fields:** `title` (text), `song` (audio file), `icon` (image file)

```json
// Response 201
{
  "message": "Song uploaded successfully",
  "song": {
    "_id": "60d603...",
    "title": "Summer Vibes 2026",
    "songPath": "uploads/songs/song-xxx.mp3",
    "iconPath": "uploads/icons/icon-xxx.jpg",
    "creator": "60d5ec...",
    "views": 0
  }
}
```

#### Top 10 Songs (Public)

```json
// GET /api/songs/top — Response 200
[
  {
    "_id": "60d603...",
    "title": "Summer Vibes 2026",
    "views": 142,
    "creator": { "_id": "60d5ec...", "username": "dj_pro" }
  }
]
```

---

### Users — `/api/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users/:userId/profile` | ⚡ Optional | Get public user profile (`isOwner` flag included) |
| `GET` | `/api/users/:userId/songs` | ❌ | Get all songs by a user (paginated) |
| `GET` | `/api/users/me/songs` | ✅ | Get my uploaded songs (paginated) |
| `PUT` | `/api/users/me` | ✅ | Update my profile (username, email, password, avatar) |
| `DELETE` | `/api/users/me` | ✅ | Delete my account + all songs and files |
| `POST` | `/api/users/favorites` | ✅ | Add a song to favorites |
| `GET` | `/api/users/favorites` | ✅ | Get my favorites list |
| `DELETE` | `/api/users/favorites/:songId` | ✅ | Remove a song from favorites |

> ⚡ **Optional Auth** — the endpoint works for anyone, but if a valid JWT is sent, `isOwner: true` is returned when viewing your own profile.

#### Get User Profile

```json
// GET /api/users/60d5ec.../profile — Response 200
{
  "user": {
    "id": "60d5ec...",
    "username": "dj_pro",
    "email": "dj@soundcloud.com",
    "avatarPath": "uploads/avatars/avatar-xxx.jpg",
    "createdAt": "2026-07-01T12:00:00.000Z"
  },
  "isOwner": true
}
```

#### Get Songs by User (Paginated)

```
GET /api/users/:userId/songs?page=1&limit=10
```

```json
// Response 200
{
  "user": { "id": "60d5ec...", "username": "dj_pro", "avatarPath": "..." },
  "songs": [ { "_id": "60d603...", "title": "Summer Vibes 2026", "views": 15 } ],
  "pagination": {
    "totalSongs": 24,
    "totalPages": 3,
    "currentPage": 1,
    "limit": 10
  }
}
```

#### Add to Favorites

```json
// POST /api/users/favorites — Body
{ "songId": "60d603..." }

// Response 200
{
  "message": "Song added to favorites successfully",
  "favorites": [ "60d603...", "60d700..." ]
}
```

---

## 🗂️ File Storage

Uploaded files are stored locally in the `uploads/` directory (excluded from git):

| File Type | Storage Path |
|---|---|
| User avatars | `uploads/avatars/` |
| Song audio | `uploads/songs/` |
| Song cover icons | `uploads/icons/` |

Files are served statically and accessible at:
```
http://localhost:3000/uploads/avatars/avatar-xxx.jpg
http://localhost:3000/uploads/songs/song-xxx.mp3
```

> **File constraints:** Images and audio files only. Maximum file size: **15MB**.

---

## 🛡️ Security Features

| Feature | Details |
|---|---|
| **Password Hashing** | bcryptjs with salt factor 10 |
| **JWT Auth** | Tokens expire in 1 hour |
| **Rate Limiting** | 100 requests per IP per 15 minutes |
| **CORS** | Configurable via `CLIENT_URL` env variable |
| **File Validation** | MIME-type and file size enforcement via Multer |
| **Centralized Error Handling** | Consistent error shapes across all endpoints |

---

## 🔄 Cascade Behaviors

The API maintains database integrity automatically:

- **Song deleted** → Song ID is removed from all users' `favorites` lists.
- **User account deleted** → All their songs (files + DB documents) are deleted, and their song IDs are removed from all users' `favorites` lists.
- **Avatar updated** → Old avatar file is deleted from disk.
- **Song icon updated** → Old icon file is deleted from disk.

---

## 🧱 Data Models

### User

| Field | Type | Description |
|---|---|---|
| `username` | String | Unique, required |
| `email` | String | Unique, lowercase, required |
| `password` | String | Hashed via bcryptjs |
| `avatarPath` | String | Path to avatar image |
| `favorites` | ObjectId[] | References to Song documents |
| `createdAt` | Date | Auto-managed by Mongoose |

### Song

| Field | Type | Description |
|---|---|---|
| `title` | String | Required |
| `songPath` | String | Path to audio file |
| `iconPath` | String | Path to cover image |
| `creator` | ObjectId | Reference to User |
| `views` | Number | Playback count, default 0 |
| `createdAt` | Date | Auto-managed by Mongoose |

---

## 📦 Dependencies

```json
{
  "bcryptjs": "^3.0.3",
  "cors": "^2.8.6",
  "dotenv": "^17.4.2",
  "express": "^5.2.1",
  "express-rate-limit": "^8.5.2",
  "jsonwebtoken": "^9.0.3",
  "mongoose": "^9.7.3",
  "multer": "^2.2.0"
}
```

---

## 📄 License

ISC
