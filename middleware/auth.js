/**
 * Authentication middleware.
 * Protects private routes by verifying that a logged-in user exists in the session.
 */
function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    req.setFlash('warning', 'Please log in to access that page.');
    return res.redirect('/auth/login');
  }
  return next();
}

/**
 * Redirects already-authenticated users away from guest-only pages (like /auth/login).
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = {
  requireLogin,
  redirectIfAuthenticated
};
