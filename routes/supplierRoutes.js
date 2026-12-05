const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { requireLogin } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(requireLogin);

// Staff and Admin can view suppliers and supplier details
router.get('/', supplierController.listSuppliers);
router.get('/new', requireRole('admin'), supplierController.showCreateForm);
router.post('/', requireRole('admin'), supplierController.createSupplier);
router.get('/:id', supplierController.showSupplierDetails);
router.get('/:id/edit', requireRole('admin'), supplierController.showEditForm);
router.post('/:id/edit', requireRole('admin'), supplierController.updateSupplier);
router.post('/:id/delete', requireRole('admin'), supplierController.deleteSupplier);

module.exports = router;
