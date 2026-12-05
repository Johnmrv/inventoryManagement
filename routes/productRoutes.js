const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

// All product routes require login
router.use(requireLogin);

// Staff and Admin can view, create, edit, and adjust stock
router.get('/', productController.listProducts);
router.get('/new', productController.showCreateForm);
router.post('/', productController.createProduct);
router.get('/:id', productController.showProductDetails);
router.get('/:id/edit', productController.showEditForm);
router.post('/:id/edit', productController.updateProduct);
router.post('/:id/stock', productController.adjustStock);

// Only Admin can delete products
router.post('/:id/delete', requireRole('admin'), productController.deleteProduct);

module.exports = router;
