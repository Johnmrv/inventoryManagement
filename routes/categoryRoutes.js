const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(requireLogin);

// Staff and Admin can view categories
router.get('/', categoryController.listCategories);

// Only Admin can create, edit, or delete categories
router.get('/new', requireRole('admin'), categoryController.showCreateForm);
router.post('/', requireRole('admin'), categoryController.createCategory);
router.get('/:id/edit', requireRole('admin'), categoryController.showEditForm);
router.post('/:id/edit', requireRole('admin'), categoryController.updateCategory);
router.post('/:id/delete', requireRole('admin'), categoryController.deleteCategory);

module.exports = router;
