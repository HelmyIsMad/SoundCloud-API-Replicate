const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const songRoutes = require('./routes/songRoutes');
const userRoutes = require('./routes/userRoutes');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Global rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || '*'
}));

app.use(express.json());

// Serve uploads folder statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Quick health check / welcome endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'SoundCloud API Clone',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login'
      },
      songs: {
        upload: 'POST /api/songs',
        update: 'PUT /api/songs/:id',
        delete: 'DELETE /api/songs/:id',
        top: 'GET /api/songs/top',
        getById: 'GET /api/songs/:id'
      },
      users: {
        profile: 'GET /api/users/:userId/profile',
        songsByUser: 'GET /api/users/:userId/songs',
        mySongs: 'GET /api/users/me/songs',
        updateProfile: 'PUT /api/users/me',
        deleteAccount: 'DELETE /api/users/me',
        addFavorite: 'POST /api/users/favorites',
        getFavorites: 'GET /api/users/favorites',
        removeFavorite: 'DELETE /api/users/favorites/:songId'
      }
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/songs', songRoutes);
app.use('/api/users', userRoutes);

// Centralized error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => console.log(`Listening on port ${PORT}`));