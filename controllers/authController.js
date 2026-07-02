const User = require('../models/user');
const jwt = require('jsonwebtoken');

// Email validation helper
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Register controller
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate inputs
    const errors = [];
    if (!username || typeof username !== 'string' || username.trim().length < 3) {
      errors.push('Username is required and must be at least 3 characters long');
    }
    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      errors.push('A valid email address is required');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.push('Password is required and must be at least 6 characters long');
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Check if user already exists
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { username: username.trim() }
      ]
    });

    if (existingUser) {
      if (existingUser.email === normalizedEmail) {
        return res.status(400).json({ error: 'Email is already in use' });
      }
      return res.status(400).json({ error: 'Username is already in use' });
    }

    // Create user
    const avatarPath = req.file ? req.file.path.replace(/\\/g, '/') : '';
    const user = new User({
      username: username.trim(),
      email: normalizedEmail,
      password,
      avatarPath
    });

    await user.save();

    // Generate token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatarPath: user.avatarPath
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Login controller
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate inputs
    const errors = [];
    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      errors.push('A valid email address is required');
    }
    if (!password || typeof password !== 'string') {
      errors.push('Password is required');
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Find user
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
