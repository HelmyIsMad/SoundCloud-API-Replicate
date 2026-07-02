const express = require('express');
const router = express.Router();
const songController = require('../controllers/songController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// POST /api/songs
// Upload a new song with its audio track ('song') and cover art ('icon')
router.post(
  '/',
  auth,
  upload.fields([
    { name: 'song', maxCount: 1 },
    { name: 'icon', maxCount: 1 }
  ]),
  songController.createSong
);

// GET /api/songs/top
// Get top 10 viewed songs (public)
router.get('/top', songController.getTopSongs);

// GET /api/songs/:id
// Get a single song by ID and increment its view count (public)
router.get('/:id', songController.getSongById);

// PUT /api/songs/:id
// Update song data (title, and/or icon cover art image)
router.put('/:id', auth, upload.single('icon'), songController.updateSong);

// DELETE /api/songs/:id
// Delete song along with its files from disk
router.delete('/:id', auth, songController.deleteSong);

module.exports = router;


