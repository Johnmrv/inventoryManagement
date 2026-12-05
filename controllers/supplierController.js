const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const { encrypt } = require('../utils/crypto');

function extractSupplierError(err) {
  if (err.code === 11000) {
    return 'A supplier with that company code already exists.';
  }
  if (err.name === 'ValidationError') {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }
  return 'Could not save supplier information.';
}

/**
 * GET /suppliers
 */
async function listSuppliers(req, res, next) {
  try {
    const [supplierDocs, productCounts] = await Promise.all([
      Supplier.find().sort({ name: 1 }),
      Product.aggregate([{ $group: { _id: '$supplier', count: { $sum: 1 } } }])
    ]);

    const countMap = {};
    productCounts.forEach((item) => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    const suppliers = supplierDocs.map((doc) => doc.toDecryptedObject());

    res.render('suppliers/index', {
      title: 'Suppliers',
      suppliers,
      countMap
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /suppliers/:id
 * Shows supplier details with decrypted AES-256-GCM fields and linked products.
 */
async function showSupplierDetails(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const [supplierDoc, products] = await Promise.all([
      Supplier.findById(req.params.id),
      Product.find({ supplier: req.params.id }).populate('category', 'name').sort({ name: 1 })
    ]);

    if (!supplierDoc) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const supplier = supplierDoc.toDecryptedObject();

    res.render('suppliers/details', {
      title: supplier.name,
      supplier,
      products
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /suppliers/new (Admin only)
 */
function showCreateForm(req, res) {
  res.render('suppliers/form', {
    title: 'Add Supplier',
    mode: 'create',
    supplier: {
      name: '',
      companyCode: '',
      contactPerson: '',
      contactEmail: '',
      contactPhone: '',
      accountReference: '',
      address: ''
    },
    errorMessage: null
  });
}

/**
 * POST /suppliers (Admin only)
 * Encrypts contactPhone and accountReference with AES-256-GCM before saving.
 */
async function createSupplier(req, res, next) {
  try {
    const rawPhone = (req.body.contactPhone || '').trim();
    const rawAccountRef = (req.body.accountReference || '').trim();

    if (!rawPhone) {
      return res.status(400).render('suppliers/form', {
        title: 'Add Supplier',
        mode: 'create',
        supplier: req.body,
        errorMessage: 'Contact phone is required.'
      });
    }

    const supplier = new Supplier({
      name: (req.body.name || '').trim(),
      companyCode: (req.body.companyCode || '').trim().toUpperCase(),
      contactPerson: (req.body.contactPerson || '').trim(),
      contactEmail: (req.body.contactEmail || '').trim().toLowerCase(),
      contactPhone: encrypt(rawPhone),
      accountReference: rawAccountRef ? encrypt(rawAccountRef) : '',
      address: (req.body.address || '').trim()
    });

    await supplier.save();
    req.setFlash(
      'success',
      `Supplier "${supplier.name}" created with AES-256-GCM encrypted contact phone and account reference.`
    );
    return res.redirect('/suppliers');
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      return res.status(400).render('suppliers/form', {
        title: 'Add Supplier',
        mode: 'create',
        supplier: req.body,
        errorMessage: extractSupplierError(err)
      });
    }
    return next(err);
  }
}

/**
 * GET /suppliers/:id/edit (Admin only)
 */
async function showEditForm(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const supplierDoc = await Supplier.findById(req.params.id);
    if (!supplierDoc) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const decrypted = supplierDoc.toDecryptedObject();
    res.render('suppliers/form', {
      title: `Edit ${decrypted.name}`,
      mode: 'edit',
      supplier: {
        _id: decrypted._id,
        name: decrypted.name,
        companyCode: decrypted.companyCode,
        contactPerson: decrypted.contactPerson,
        contactEmail: decrypted.contactEmail,
        contactPhone: decrypted.decryptedPhone,
        accountReference: decrypted.decryptedAccountReference,
        address: decrypted.address
      },
      errorMessage: null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /suppliers/:id/edit (Admin only)
 */
async function updateSupplier(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const rawPhone = (req.body.contactPhone || '').trim();
    const rawAccountRef = (req.body.accountReference || '').trim();

    if (!rawPhone) {
      return res.status(400).render('suppliers/form', {
        title: 'Edit Supplier',
        mode: 'edit',
        supplier: { ...req.body, _id: req.params.id },
        errorMessage: 'Contact phone is required.'
      });
    }

    supplier.name = (req.body.name || '').trim();
    supplier.companyCode = (req.body.companyCode || '').trim().toUpperCase();
    supplier.contactPerson = (req.body.contactPerson || '').trim();
    supplier.contactEmail = (req.body.contactEmail || '').trim().toLowerCase();
    supplier.contactPhone = encrypt(rawPhone);
    supplier.accountReference = rawAccountRef ? encrypt(rawAccountRef) : '';
    supplier.address = (req.body.address || '').trim();

    await supplier.save();
    req.setFlash('success', `Supplier "${supplier.name}" updated successfully.`);
    return res.redirect(`/suppliers/${supplier._id}`);
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      return res.status(400).render('suppliers/form', {
        title: 'Edit Supplier',
        mode: 'edit',
        supplier: { ...req.body, _id: req.params.id },
        errorMessage: extractSupplierError(err)
      });
    }
    return next(err);
  }
}

/**
 * POST /suppliers/:id/delete (Admin only)
 */
async function deleteSupplier(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Supplier Not Found' });
    }

    const linkedProducts = await Product.countDocuments({ supplier: req.params.id });
    if (linkedProducts > 0) {
      req.setFlash(
        'danger',
        `Cannot delete this supplier because ${linkedProducts} product(s) still reference it.`
      );
      return res.redirect('/suppliers');
    }

    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) {
      req.setFlash('warning', 'Supplier was not found.');
      return res.redirect('/suppliers');
    }

    req.setFlash('success', `Supplier "${deleted.name}" was deleted.`);
    return res.redirect('/suppliers');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listSuppliers,
  showSupplierDetails,
  showCreateForm,
  createSupplier,
  showEditForm,
  updateSupplier,
  deleteSupplier
};
