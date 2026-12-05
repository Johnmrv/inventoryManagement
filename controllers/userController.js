const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const SALT_ROUNDS = 12;

function extractUserError(err) {
  if (err.code === 11000) {
    return 'A user with that username or email already exists.';
  }
  if (err.name === 'ValidationError') {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }
  return 'Could not save user account.';
}

/**
 * GET /users (Admin only)
 */
async function listUsers(req, res, next) {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    res.render('users/index', {
      title: 'User Management',
      users
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /users/new (Admin only)
 */
function showCreateForm(req, res) {
  res.render('users/form', {
    title: 'Create User Account',
    formData: {
      fullName: '',
      username: '',
      email: '',
      role: 'staff'
    },
    errorMessage: null
  });
}

/**
 * POST /users (Admin only)
 * Hashes password with bcryptjs (12 rounds) before saving.
 */
async function createUser(req, res, next) {
  try {
    const fullName = (req.body.fullName || '').trim();
    const username = (req.body.username || '').trim().toLowerCase();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const role = ['admin', 'staff'].includes(req.body.role) ? req.body.role : 'staff';

    if (password.length < 8) {
      return res.status(400).render('users/form', {
        title: 'Create User Account',
        formData: { fullName, username, email, role },
        errorMessage: 'Password must be at least 8 characters long.'
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = new User({
      fullName,
      username,
      email,
      passwordHash,
      role,
      isActive: true
    });

    await user.save();
    req.setFlash('success', `User account "${user.username}" (${user.role}) created successfully.`);
    return res.redirect('/users');
  } catch (err) {
    if (err.code === 11000 || err.name === 'ValidationError') {
      return res.status(400).render('users/form', {
        title: 'Create User Account',
        formData: {
          fullName: req.body.fullName || '',
          username: req.body.username || '',
          email: req.body.email || '',
          role: req.body.role || 'staff'
        },
        errorMessage: extractUserError(err)
      });
    }
    return next(err);
  }
}

/**
 * POST /users/:id/role (Admin only)
 * Updates a user's role or active status.
 */
async function updateUserRole(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.setFlash('danger', 'Invalid user ID.');
      return res.redirect('/users');
    }

    if (req.params.id === req.session.user.id) {
      req.setFlash('warning', 'You cannot change your own role or deactivate your own account.');
      return res.redirect('/users');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      req.setFlash('warning', 'User account not found.');
      return res.redirect('/users');
    }

    const newRole = req.body.role;
    const isActive = req.body.isActive === 'true';

    if (!['admin', 'staff'].includes(newRole)) {
      req.setFlash('danger', 'Invalid role selected.');
      return res.redirect('/users');
    }

    user.role = newRole;
    user.isActive = isActive;
    await user.save();

    req.setFlash(
      'success',
      `Updated "${user.username}" to role "${user.role}" (${user.isActive ? 'Active' : 'Inactive'}).`
    );
    return res.redirect('/users');
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /users/:id/delete (Admin only)
 */
async function deleteUser(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.setFlash('danger', 'Invalid user ID.');
      return res.redirect('/users');
    }

    if (req.params.id === req.session.user.id) {
      req.setFlash('warning', 'You cannot delete your own logged-in account.');
      return res.redirect('/users');
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      req.setFlash('warning', 'User account not found.');
      return res.redirect('/users');
    }

    req.setFlash('success', `User account "${deleted.username}" was deleted.`);
    return res.redirect('/users');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listUsers,
  showCreateForm,
  createUser,
  updateUserRole,
  deleteUser
};
