const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractValidationMessage(err) {
  if (err.code === 11000) {
    return 'A product with that SKU already exists.';
  }
  if (err.name === 'ValidationError') {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }
  return 'An unexpected error occurred while saving the product.';
}

/**
 * GET /products
 * Lists products with keyword search, category/status filtering, sorting, and pagination.
 */
async function listProducts(req, res, next) {
  try {
    const search = (req.query.search || '').trim();
    const categoryFilter = (req.query.category || '').trim();
    const statusFilter = (req.query.status || '').trim();
    const sortKey = (req.query.sort || 'updatedDesc').trim();
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 8;

    const filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { sku: regex }];
    }
    if (categoryFilter && mongoose.Types.ObjectId.isValid(categoryFilter)) {
      filter.category = categoryFilter;
    }
    if (['In Stock', 'Low Stock', 'Out of Stock'].includes(statusFilter)) {
      filter.status = statusFilter;
    }

    const sortOptions = {
      updatedDesc: { updatedAt: -1 },
      nameAsc: { name: 1 },
      nameDesc: { name: -1 },
      qtyAsc: { quantity: 1 },
      qtyDesc: { quantity: -1 },
      priceAsc: { unitPrice: 1 },
      priceDesc: { unitPrice: -1 }
    };
    const sortQuery = sortOptions[sortKey] || sortOptions.updatedDesc;

    const [totalItems, categories] = await Promise.all([
      Product.countDocuments(filter),
      Category.find().sort({ name: 1 })
    ]);

    const totalPages = Math.max(Math.ceil(totalItems / limit), 1);
    const safePage = Math.min(page, totalPages);

    const products = await Product.find(filter)
      .populate('category', 'name code')
      .populate('supplier', 'name companyCode')
      .sort(sortQuery)
      .skip((safePage - 1) * limit)
      .limit(limit);

    res.render('products/index', {
      title: 'Products',
      products,
      categories,
      filters: {
        search,
        category: categoryFilter,
        status: statusFilter,
        sort: sortKey
      },
      pagination: {
        page: safePage,
        totalPages,
        totalItems,
        limit
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /products/new
 */
async function showCreateForm(req, res, next) {
  try {
    const [categories, suppliers] = await Promise.all([
      Category.find().sort({ name: 1 }),
      Supplier.find().sort({ name: 1 })
    ]);

    res.render('products/form', {
      title: 'Add Product',
      mode: 'create',
      product: {
        sku: '',
        name: '',
        category: '',
        supplier: '',
        quantity: 0,
        reorderLevel: 10,
        unitPrice: '',
        description: ''
      },
      categories,
      suppliers,
      errorMessage: null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /products
 */
async function createProduct(req, res, next) {
  const formValues = {
    sku: (req.body.sku || '').trim().toUpperCase(),
    name: (req.body.name || '').trim(),
    category: (req.body.category || '').trim(),
    supplier: (req.body.supplier || '').trim(),
    quantity: Number(req.body.quantity),
    reorderLevel: Number(req.body.reorderLevel),
    unitPrice: Number(req.body.unitPrice),
    description: (req.body.description || '').trim()
  };

  try {
    if (
      !formValues.sku ||
      !formValues.name ||
      !mongoose.Types.ObjectId.isValid(formValues.category) ||
      !mongoose.Types.ObjectId.isValid(formValues.supplier) ||
      Number.isNaN(formValues.quantity) ||
      Number.isNaN(formValues.reorderLevel) ||
      Number.isNaN(formValues.unitPrice)
    ) {
      const [categories, suppliers] = await Promise.all([
        Category.find().sort({ name: 1 }),
        Supplier.find().sort({ name: 1 })
      ]);
      return res.status(400).render('products/form', {
        title: 'Add Product',
        mode: 'create',
        product: req.body,
        categories,
        suppliers,
        errorMessage: 'Please complete all required fields with valid values.'
      });
    }

    const product = new Product({
      ...formValues,
      createdBy: req.session.user.id,
      updatedBy: req.session.user.id
    });

    await product.save();
    req.setFlash('success', `Product "${product.name}" (${product.sku}) was created successfully.`);
    return res.redirect('/products');
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      const [categories, suppliers] = await Promise.all([
        Category.find().sort({ name: 1 }),
        Supplier.find().sort({ name: 1 })
      ]);
      return res.status(400).render('products/form', {
        title: 'Add Product',
        mode: 'create',
        product: req.body,
        categories,
        suppliers,
        errorMessage: extractValidationMessage(err)
      });
    }
    return next(err);
  }
}

/**
 * GET /products/:id
 * Shows full product details with populated Category, Supplier (decrypted contact info), and Users.
 */
async function showProductDetails(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const product = await Product.findById(req.params.id)
      .populate('category')
      .populate('supplier')
      .populate('createdBy', 'fullName username role')
      .populate('updatedBy', 'fullName username role');

    if (!product) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const decryptedSupplier = product.supplier ? product.supplier.toDecryptedObject() : null;

    res.render('products/details', {
      title: `${product.name} (${product.sku})`,
      product,
      supplier: decryptedSupplier
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /products/:id/edit
 */
async function showEditForm(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const [product, categories, suppliers] = await Promise.all([
      Product.findById(req.params.id),
      Category.find().sort({ name: 1 }),
      Supplier.find().sort({ name: 1 })
    ]);

    if (!product) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    res.render('products/form', {
      title: `Edit ${product.name}`,
      mode: 'edit',
      product,
      categories,
      suppliers,
      errorMessage: null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /products/:id/edit
 */
async function updateProduct(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    product.sku = (req.body.sku || '').trim().toUpperCase();
    product.name = (req.body.name || '').trim();
    product.category = (req.body.category || '').trim();
    product.supplier = (req.body.supplier || '').trim();
    product.quantity = Number(req.body.quantity);
    product.reorderLevel = Number(req.body.reorderLevel);
    product.unitPrice = Number(req.body.unitPrice);
    product.description = (req.body.description || '').trim();
    product.updatedBy = req.session.user.id;

    await product.save();
    req.setFlash('success', `Product "${product.name}" was updated successfully.`);
    return res.redirect(`/products/${product._id}`);
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError' || err.name === 'CastError') {
      const [categories, suppliers] = await Promise.all([
        Category.find().sort({ name: 1 }),
        Supplier.find().sort({ name: 1 })
      ]);
      return res.status(400).render('products/form', {
        title: 'Edit Product',
        mode: 'edit',
        product: { ...req.body, _id: req.params.id },
        categories,
        suppliers,
        errorMessage: extractValidationMessage(err)
      });
    }
    return next(err);
  }
}

/**
 * POST /products/:id/stock
 * Quickly adds (Stock In) or subtracts (Stock Out) inventory units.
 */
async function adjustStock(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const action = req.body.action;
    const amount = parseInt(req.body.amount, 10);

    if (!['in', 'out'].includes(action) || Number.isNaN(amount) || amount <= 0) {
      req.setFlash('danger', 'Please enter a valid positive quantity for stock adjustment.');
      return res.redirect(`/products/${product._id}`);
    }

    if (action === 'out' && amount > product.quantity) {
      req.setFlash(
        'danger',
        `Cannot remove ${amount} unit(s). Only ${product.quantity} unit(s) currently in stock.`
      );
      return res.redirect(`/products/${product._id}`);
    }

    product.quantity = action === 'in' ? product.quantity + amount : product.quantity - amount;
    product.updatedBy = req.session.user.id;
    await product.save();

    const label = action === 'in' ? `Added ${amount}` : `Removed ${amount}`;
    req.setFlash(
      'success',
      `${label} unit(s) for "${product.name}". New quantity: ${product.quantity} (${product.status}).`
    );
    return res.redirect(`/products/${product._id}`);
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /products/:id/delete (Admin only)
 */
async function deleteProduct(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Product Not Found' });
    }

    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      req.setFlash('warning', 'Product was not found or already deleted.');
      return res.redirect('/products');
    }

    req.setFlash('success', `Product "${deleted.name}" (${deleted.sku}) was deleted.`);
    return res.redirect('/products');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  showCreateForm,
  createProduct,
  showProductDetails,
  showEditForm,
  updateProduct,
  adjustStock,
  deleteProduct
};
