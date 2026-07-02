const User = require('../models/user');
const Song = require('../models/song');
const mongoose = require('mongoose');
const fs = require('fs');


// Email validation helper
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Helper to delete a file safely
const deleteFileSafe = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error(`Error deleting file at ${filePath}:`, err);
    }
  }
};

// Add song to favorites
exports.addToFavorite = async (req, res, next) => {
  try {
    const { songId } = req.body;

    if (!songId) {
      return res.status(400).json({ error: 'Song ID is required' });
    }

    if (!mongoose.Types.ObjectId.isValid(songId)) {
      return res.status(400).json({ error: 'Invalid Song ID format' });
    }

    const song = await Song.findById(songId);
    if (!song) {
      return res.status(404).json({ error: 'Song not found' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $addToSet: { favorites: songId } },
      { new: true }
    ).populate('favorites');

    res.json({
      message: 'Song added to favorites successfully',
      favorites: user.favorites
    });
  } catch (error) {
    console.error('Add to favorite error:', error);
    next(error);
  }
};

// Update user profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      if (req.file) deleteFileSafe(req.file.path);
      return res.status(404).json({ error: 'User not found' });
    }

    // Validate and update username
    if (username !== undefined) {
      const trimmedUsername = username.trim();
      if (trimmedUsername.length < 3) {
        if (req.file) deleteFileSafe(req.file.path);
        return res.status(400).json({ error: 'Username must be at least 3 characters long' });
      }
      if (trimmedUsername !== user.username) {
        const usernameExists = await User.findOne({ username: trimmedUsername });
        if (usernameExists) {
          if (req.file) deleteFileSafe(req.file.path);
          return res.status(400).json({ error: 'Username is already taken' });
        }
        user.username = trimmedUsername;
      }
    }

    // Validate and update email
    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase().trim();
      if (!isValidEmail(normalizedEmail)) {
        if (req.file) deleteFileSafe(req.file.path);
        return res.status(400).json({ error: 'A valid email address is required' });
      }
      if (normalizedEmail !== user.email) {
        const emailExists = await User.findOne({ email: normalizedEmail });
        if (emailExists) {
          if (req.file) deleteFileSafe(req.file.path);
          return res.status(400).json({ error: 'Email is already in use' });
        }
        user.email = normalizedEmail;
      }
    }

    // Validate and update password
    if (password !== undefined) {
      if (password.length < 6) {
        if (req.file) deleteFileSafe(req.file.path);
        return res.status(400).json({ error: 'Password must be at least 6 characters long' });
      }
      user.password = password; // pre-save hook will hash it automatically
    }

    // Process new avatar if uploaded
    if (req.file) {
      const oldAvatar = user.avatarPath;
      user.avatarPath = req.file.path.replace(/\\/g, '/');
      // Delete old avatar from disk
      deleteFileSafe(oldAvatar);
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatarPath: user.avatarPath
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    if (req.file) deleteFileSafe(req.file.path);
    next(error);
  }
};

// Delete user account (cascade deletions)
exports.deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 1. Find all songs created by this user
    const songs = await Song.find({ creator: user._id });

    // 2. Delete song tracks and icons from disk
    songs.forEach(song => {
      deleteFileSafe(song.songPath);
      deleteFileSafe(song.iconPath);
    });

    // 3. Delete song documents from DB
    await Song.deleteMany({ creator: user._id });

    // Pull the deleted songs from everyone's favorites lists
    const songIds = songs.map(song => song._id);
    if (songIds.length > 0) {
      await User.updateMany(
        { favorites: { $in: songIds } },
        { $pull: { favorites: { $in: songIds } } }
      );
    }

    // 4. Delete user's avatar from disk
    deleteFileSafe(user.avatarPath);

    // 5. Delete user from DB
    await User.findByIdAndDelete(user._id);

    res.json({
      message: 'Account and all associated uploads deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    next(error);
  }
};

// Get all songs created by a specific user (public)
exports.getSongsByUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Parse page and limit from query parameters
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const songs = await Song.find({ creator: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('creator', 'username email avatarPath');

    const totalSongs = await Song.countDocuments({ creator: userId });
    const totalPages = Math.ceil(totalSongs / limit);

    res.json({
      user: {
        id: user._id,
        username: user.username,
        avatarPath: user.avatarPath
      },
      songs,
      pagination: {
        totalSongs,
        totalPages,
        currentPage: page,
        limit
      }
    });
  } catch (error) {
    console.error('Get songs by user error:', error);
    next(error);
  }
};

// Remove a song from the current user's favorites
exports.removeFromFavorite = async (req, res, next) => {
  try {
    const { songId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(songId)) {
      return res.status(400).json({ error: 'Invalid Song ID format' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $pull: { favorites: songId } },
      { new: true }
    ).populate('favorites');

    res.json({
      message: 'Song removed from favorites successfully',
      favorites: user.favorites
    });
  } catch (error) {
    console.error('Remove from favorite error:', error);
    next(error);
  }
};

// Get current user's full favorites list
exports.getFavorites = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate({
        path: 'favorites',
        populate: { path: 'creator', select: 'username avatarPath' }
      });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ favorites: user.favorites });
  } catch (error) {
    console.error('Get favorites error:', error);
    next(error);
  }
};

// Get a user's public profile by userId (any user, optional auth for isOwner flag)
exports.getProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Determine ownership — req.user is set by optionalAuth if a valid token was sent
    const isOwner = req.user?.userId === user._id.toString();

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatarPath: user.avatarPath,
        createdAt: user.createdAt
      },
      isOwner
    });
  } catch (error) {
    console.error('Get profile error:', error);
    next(error);
  }
};

// Get all songs uploaded by the logged-in user (authenticated, private)
exports.getMySongs = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const songs = await Song.find({ creator: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('creator', 'username email avatarPath');

    const totalSongs = await Song.countDocuments({ creator: userId });
    const totalPages = Math.ceil(totalSongs / limit);

    res.json({
      songs,
      pagination: {
        totalSongs,
        totalPages,
        currentPage: page,
        limit
      }
    });
  } catch (error) {
    console.error('Get my songs error:', error);
    next(error);
  }
};



