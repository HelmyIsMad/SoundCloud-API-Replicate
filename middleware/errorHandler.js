const multer = require('multer');

// Centralized error handling middleware
// Must be registered LAST in app.js (after all routes)
const errorHandler = (err, req, res, next) => {
  // Log the error for server-side debugging
  console.error(err);

  // Handle multer-specific errors (file upload failures)
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File is too large. Maximum allowed size is 15MB.' });
    }
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }

  // Handle custom file type validation errors thrown from multer fileFilter
  if (err.message && (
    err.message.includes('Only image files') ||
    err.message.includes('Only audio files')
  )) {
    return res.status(400).json({ error: err.message });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ errors: messages });
  }

  // Handle Mongoose duplicate key errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ error: `${field} is already in use` });
  }

  // Generic fallback
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: err.message || 'Internal server error'
  });
};

module.exports = errorHandler;
