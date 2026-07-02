const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const { optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

// POST /api/users/favorites — add song to favorites (authenticated)
router.post('/favorites', auth, userController.addToFavorite);

// GET /api/users/favorites — fetch current user's favorites (authenticated)
router.get('/favorites', auth, userController.getFavorites);

// DELETE /api/users/favorites/:songId — remove song from favorites (authenticated)
router.delete('/favorites/:songId', auth, userController.removeFromFavorite);

// GET /api/users/me/songs — fetch current user's uploaded songs (authenticated)
router.get('/me/songs', auth, userController.getMySongs);

// GET /api/users/:userId/songs — fetch all songs by a user (public)
router.get('/:userId/songs', userController.getSongsByUser);


// GET /api/users/:userId/profile — fetch a user's public profile (public, isOwner flag if logged in)
router.get('/:userId/profile', optionalAuth, userController.getProfile);

// PUT /api/users/me — update user profile (authenticated)
router.put('/me', auth, upload.single('avatar'), userController.updateProfile);

// DELETE /api/users/me — delete account with cascade (authenticated)
router.delete('/me', auth, userController.deleteAccount);

module.exports = router;
