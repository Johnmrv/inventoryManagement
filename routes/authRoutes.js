const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireLogin, redirectIfAuthenticated } = require('../middleware/auth');

router.get('/login', redirectIfAuthenticated, authController.showLogin);
router.post('/login', redirectIfAuthenticated, authController.login);
router.post('/logout', requireLogin, authController.logout);

module.exports = router;
