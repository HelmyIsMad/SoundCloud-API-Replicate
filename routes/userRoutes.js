const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// POST /api/users/favorites
// Add a song to the user's favorites list by songId
router.post('/favorites', auth, userController.addToFavorite);

// GET /api/users/:userId/songs
// Fetch all songs created by a specific user (public)
router.get('/:userId/songs', userController.getSongsByUser);

// PUT /api/users/me
// Update user profile (username, email, password, and/or avatar)
router.put('/me', auth, upload.single('avatar'), userController.updateProfile);

// DELETE /api/users/me
// Delete user account along with their songs, covers, and files
router.delete('/me', auth, userController.deleteAccount);


module.exports = router;

