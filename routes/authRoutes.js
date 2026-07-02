const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const upload = require('../middleware/upload');

// POST /api/auth/register
router.post('/register', upload.single('avatar'), authController.register);

// POST /api/auth/login
router.post('/login', authController.login);

module.exports = router;

