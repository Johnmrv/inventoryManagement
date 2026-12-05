const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

// Entire user management module is restricted to Admins
router.use(requireLogin, requireRole('admin'));

router.get('/', userController.listUsers);
router.get('/new', userController.showCreateForm);
router.post('/', userController.createUser);
router.post('/:id/role', userController.updateUserRole);
router.post('/:id/delete', userController.deleteUser);

module.exports = router;
