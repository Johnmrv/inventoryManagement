/**
 * Attaches a lightweight flash message helper and common template locals
 * to every request/response.
 */
function attachLocals(req, res, next) {
  req.setFlash = (type, message) => {
    if (req.session) {
      req.session.flash = { type, message };
    }
  };

  res.locals.flash = req.session && req.session.flash ? req.session.flash : null;
  if (req.session && req.session.flash) {
    delete req.session.flash;
  }

  res.locals.currentUser = req.session && req.session.user ? req.session.user : null;
  res.locals.currentPath = req.path;

  next();
}

module.exports = attachLocals;
