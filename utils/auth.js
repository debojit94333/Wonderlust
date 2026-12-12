const User = require("../models/user.js");
const ExpressError = require("./ExpressError.js");

/**
 * Loads the logged-in user (if any) from session onto req.user and res.locals.currentUser.
 */
async function attachCurrentUser(req, res, next) {
  res.locals.currentUser = null;
  req.user = null;

  const userId = req.session?.userId;
  if (!userId) {
    return next();
  }

  try {
    const user = await User.findById(userId).select("-passwordHash");
    if (user) {
      req.user = user;
      res.locals.currentUser = user;
    } else if (req.session) {
      delete req.session.userId;
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Requires an authenticated session.
 */
function requireAuth(req, res, next) {
  if (req.user) {
    return next();
  }

  if (
    req.method === "GET" &&
    req.headers.accept &&
    req.headers.accept.includes("text/html")
  ) {
    if (req.session) {
      req.session.returnTo = req.originalUrl;
    }
    req.flash?.("error", "Please log in to continue.");
    return res.redirect("/login");
  }

  return next(new ExpressError(401, "Authentication required. Please log in."));
}

/**
 * Requires admin role. Must run after requireAuth (or checks req.user).
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return requireAuth(req, res, next);
  }

  if (req.user.role !== "admin") {
    return next(
      new ExpressError(
        403,
        "Forbidden: Only administrators can create, edit, or delete listings."
      )
    );
  }

  return next();
}

module.exports = {
  attachCurrentUser,
  requireAuth,
  requireAdmin,
};
