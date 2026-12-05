const bcrypt = require('bcryptjs');
const User = require('../models/User');

/**
 * GET /auth/login
 * Renders the login screen.
 */
function showLogin(req, res) {
  const loggedOut = req.query.loggedOut === '1';
  res.render('auth/login', {
    title: 'Login',
    loggedOut,
    formData: { identifier: '' },
    errorMessage: null
  });
}

/**
 * POST /auth/login
 * Verifies credentials with bcrypt.compare(), regenerates the session,
 * and redirects to the dashboard.
 */
async function login(req, res, next) {
  try {
    const identifier = (req.body.identifier || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!identifier || !password) {
      return res.status(400).render('auth/login', {
        title: 'Login',
        loggedOut: false,
        formData: { identifier },
        errorMessage: 'Please enter both username/email and password.'
      });
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }]
    });

    if (!user) {
      return res.status(401).render('auth/login', {
        title: 'Login',
        loggedOut: false,
        formData: { identifier },
        errorMessage: 'Invalid username/email or password.'
      });
    }

    if (!user.isActive) {
      return res.status(403).render('auth/login', {
        title: 'Login',
        loggedOut: false,
        formData: { identifier },
        errorMessage: 'Your account is currently deactivated. Contact an administrator.'
      });
    }

    // Compare submitted password against the stored bcrypt hash (never decrypt)
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).render('auth/login', {
        title: 'Login',
        loggedOut: false,
        formData: { identifier },
        errorMessage: 'Invalid username/email or password.'
      });
    }

    // Regenerate session ID on login to prevent session fixation attacks
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return next(regenErr);
      }

      req.session.user = {
        id: user._id.toString(),
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        role: user.role
      };
      req.session.flash = {
        type: 'success',
        message: `Welcome back, ${user.fullName}!`
      };

      return req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        return res.redirect('/dashboard');
      });
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /auth/logout
 * Destroys the session in MongoDB and clears the session cookie.
 */
function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie('inventory.sid');
    return res.redirect('/auth/login?loggedOut=1');
  });
}

module.exports = {
  showLogin,
  login,
  logout
};
