const Song = require('../models/song');
const User = require('../models/user');
const fs = require('fs');
const mongoose = require('mongoose');



// Helper to delete files in case of errors
const deleteFiles = (filesObj) => {
  if (!filesObj) return;
  Object.values(filesObj).forEach(fileArray => {
    fileArray.forEach(file => {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error(`Error deleting file ${file.path}:`, err);
        }
      }
    });
  });
};

// Helper to delete a single file safely
const deleteFileSafe = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error(`Error deleting file at ${filePath}:`, err);
    }
  }
};

// Create a new song
exports.createSong = async (req, res, next) => {
  try {
    const { title } = req.body;

    // Validate inputs
    const errors = [];
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      errors.push('Song title is required');
    }

    if (!req.files || !req.files['song']) {
      errors.push('Song audio file is required');
    }

    if (!req.files || !req.files['icon']) {
      errors.push('Song icon/cover image is required');
    }

    if (errors.length > 0) {
      // Clean up uploaded files since validation failed
      deleteFiles(req.files);
      return res.status(400).json({ errors });
    }

    // Extract paths
    const songPath = req.files['song'][0].path.replace(/\\/g, '/');
    const iconPath = req.files['icon'][0].path.replace(/\\/g, '/');

    // Create song document
    const song = new Song({
      title: title.trim(),
      songPath,
      iconPath,
      creator: req.user.userId // attached by auth middleware
    });

    await song.save();

    res.status(201).json({
      message: 'Song uploaded successfully',
      song
    });
  } catch (error) {
    console.error('Create song error:', error);
    // Clean up uploaded files in case of server error
    deleteFiles(req.files);
    next(error);
  }
};

// Update song data (except song audio file)
exports.updateSong = async (req, res, next) => {
  try {
    const { title } = req.body;
    const song = await Song.findById(req.params.id);

    if (!song) {
      if (req.file) deleteFileSafe(req.file.path);
      return res.status(404).json({ error: 'Song not found' });
    }

    // Check authorization (only the creator can update)
    if (song.creator.toString() !== req.user.userId) {
      if (req.file) deleteFileSafe(req.file.path);
      return res.status(403).json({ error: 'You are not authorized to update this song' });
    }

    // Update title if provided
    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (trimmedTitle.length === 0) {
        if (req.file) deleteFileSafe(req.file.path);
        return res.status(400).json({ error: 'Song title cannot be empty' });
      }
      song.title = trimmedTitle;
    }

    // Process new icon if uploaded
    if (req.file) {
      const oldIcon = song.iconPath;
      song.iconPath = req.file.path.replace(/\\/g, '/');
      // Delete old icon file from disk
      deleteFileSafe(oldIcon);
    }

    await song.save();

    res.json({
      message: 'Song updated successfully',
      song
    });
  } catch (error) {
    console.error('Update song error:', error);
    if (req.file) deleteFileSafe(req.file.path);
    next(error);
  }
};

// Delete song (and its files)
exports.deleteSong = async (req, res, next) => {
  try {
    const song = await Song.findById(req.params.id);

    if (!song) {
      return res.status(404).json({ error: 'Song not found' });
    }

    // Check authorization (only the creator can delete)
    if (song.creator.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'You are not authorized to delete this song' });
    }

    // Delete files from disk
    deleteFileSafe(song.songPath);
    deleteFileSafe(song.iconPath);

    // Delete song document from database
    await Song.findByIdAndDelete(song._id);

    // Pull the deleted song from all users' favorites list
    await User.updateMany(
      { favorites: song._id },
      { $pull: { favorites: song._id } }
    );

    res.json({
      message: 'Song and all associated files deleted successfully'
    });
  } catch (error) {
    console.error('Delete song error:', error);
    next(error);
  }
};

// Get top 10 viewed songs
exports.getTopSongs = async (req, res, next) => {
  try {
    const songs = await Song.find()
      .sort({ views: -1 })
      .limit(10)
      .populate('creator', 'username email avatarPath');

    res.json(songs);
  } catch (error) {
    console.error('Get top songs error:', error);
    next(error);
  }
};

// Get single song by ID and increment view count
exports.getSongById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid song ID format' });
    }

    const song = await Song.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('creator', 'username email avatarPath');

    if (!song) {
      return res.status(404).json({ error: 'Song not found' });
    }

    res.json(song);
  } catch (error) {
    console.error('Get song by ID error:', error);
    next(error);
  }
};

