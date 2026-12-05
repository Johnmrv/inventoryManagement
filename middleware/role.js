/**
 * Role-based authorization middleware.
 * Ensures the logged-in user has one of the allowed roles.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      req.setFlash('warning', 'Please log in to continue.');
      return res.redirect('/auth/login');
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).render('errors/403', {
        title: 'Access Denied',
        requiredRoles: allowedRoles.join(', '),
        userRole: req.session.user.role
      });
    }

    return next();
  };
}

module.exports = {
  requireRole
};
