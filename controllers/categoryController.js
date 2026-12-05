const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

function extractCategoryError(err) {
  if (err.code === 11000) {
    return 'A category with that name or code already exists.';
  }
  if (err.name === 'ValidationError') {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }
  return 'Could not save the category.';
}

/**
 * GET /categories
 */
async function listCategories(req, res, next) {
  try {
    const [categories, productCounts] = await Promise.all([
      Category.find().sort({ name: 1 }),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
    ]);

    const countMap = {};
    productCounts.forEach((item) => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    res.render('categories/index', {
      title: 'Categories',
      categories,
      countMap
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /categories/new (Admin only)
 */
function showCreateForm(req, res) {
  res.render('categories/form', {
    title: 'Add Category',
    mode: 'create',
    category: { name: '', code: '', description: '' },
    errorMessage: null
  });
}

/**
 * POST /categories (Admin only)
 */
async function createCategory(req, res, next) {
  try {
    const category = new Category({
      name: (req.body.name || '').trim(),
      code: (req.body.code || '').trim().toUpperCase(),
      description: (req.body.description || '').trim()
    });

    await category.save();
    req.setFlash('success', `Category "${category.name}" created successfully.`);
    return res.redirect('/categories');
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      return res.status(400).render('categories/form', {
        title: 'Add Category',
        mode: 'create',
        category: req.body,
        errorMessage: extractCategoryError(err)
      });
    }
    return next(err);
  }
}

/**
 * GET /categories/:id/edit (Admin only)
 */
async function showEditForm(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Category Not Found' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).render('errors/404', { title: 'Category Not Found' });
    }

    res.render('categories/form', {
      title: `Edit ${category.name}`,
      mode: 'edit',
      category,
      errorMessage: null
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /categories/:id/edit (Admin only)
 */
async function updateCategory(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Category Not Found' });
    }

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).render('errors/404', { title: 'Category Not Found' });
    }

    category.name = (req.body.name || '').trim();
    category.code = (req.body.code || '').trim().toUpperCase();
    category.description = (req.body.description || '').trim();

    await category.save();
    req.setFlash('success', `Category "${category.name}" updated successfully.`);
    return res.redirect('/categories');
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      return res.status(400).render('categories/form', {
        title: 'Edit Category',
        mode: 'edit',
        category: { ...req.body, _id: req.params.id },
        errorMessage: extractCategoryError(err)
      });
    }
    return next(err);
  }
}

/**
 * POST /categories/:id/delete (Admin only)
 */
async function deleteCategory(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Category Not Found' });
    }

    const linkedProducts = await Product.countDocuments({ category: req.params.id });
    if (linkedProducts > 0) {
      req.setFlash(
        'danger',
        `Cannot delete this category because ${linkedProducts} product(s) still belong to it.`
      );
      return res.redirect('/categories');
    }

    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      req.setFlash('warning', 'Category was not found.');
      return res.redirect('/categories');
    }

    req.setFlash('success', `Category "${deleted.name}" was deleted.`);
    return res.redirect('/categories');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCategories,
  showCreateForm,
  createCategory,
  showEditForm,
  updateCategory,
  deleteCategory
};
