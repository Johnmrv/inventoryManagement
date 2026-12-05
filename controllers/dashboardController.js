const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const User = require('../models/User');

/**
 * GET /dashboard
 * Displays inventory summary cards, low-stock alerts, and recently updated items.
 */
async function showDashboard(req, res, next) {
  try {
    const [
      totalProducts,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      totalCategories,
      totalSuppliers,
      totalUsers,
      inventoryValueAgg,
      recentProducts,
      alertProducts
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'In Stock' }),
      Product.countDocuments({ status: 'Low Stock' }),
      Product.countDocuments({ status: 'Out of Stock' }),
      Category.countDocuments(),
      Supplier.countDocuments(),
      User.countDocuments(),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalUnits: { $sum: '$quantity' },
            totalValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } }
          }
        }
      ]),
      Product.find()
        .populate('category', 'name code')
        .populate('supplier', 'name companyCode')
        .sort({ updatedAt: -1 })
        .limit(5),
      Product.find({ status: { $in: ['Low Stock', 'Out of Stock'] } })
        .populate('category', 'name')
        .populate('supplier', 'name')
        .sort({ quantity: 1 })
        .limit(6)
    ]);

    const totals = inventoryValueAgg[0] || { totalUnits: 0, totalValue: 0 };

    res.render('dashboard', {
      title: 'Dashboard',
      stats: {
        totalProducts,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        totalCategories,
        totalSuppliers,
        totalUsers,
        totalUnits: totals.totalUnits,
        totalValue: totals.totalValue
      },
      recentProducts,
      alertProducts
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  showDashboard
};
