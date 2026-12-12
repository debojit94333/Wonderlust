const express = require("express");
const router = express.Router();
const User = require("../models/user.js");
const asyncWrap = require("../utils/wrapAsync.js");

// Login Page
router.get("/login", (req, res) => {
  if (req.user) {
    return res.redirect("/listings");
  }
  res.render("auth/login.ejs", { errorMsg: null });
});

// Login Handler
router.post(
  "/login",
  asyncWrap(async (req, res) => {
    const identifier =
      typeof req.body?.identifier === "string"
        ? req.body.identifier.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!identifier || !password) {
      return res.status(400).render("auth/login.ejs", {
        errorMsg: "Username/email and password are required.",
      });
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user || !user.checkPassword(password)) {
      return res.status(401).render("auth/login.ejs", {
        errorMsg: "Invalid credentials. Please check your username/email and password.",
      });
    }

    req.session.userId = user._id.toString();
    const redirectTo = req.session.returnTo || "/listings";
    delete req.session.returnTo;

    req.flash?.(
      "success",
      `Welcome back, ${user.username}! Signed in as ${user.role}.`
    );
    res.redirect(redirectTo);
  })
);

// Signup Page
router.get("/signup", (req, res) => {
  if (req.user) {
    return res.redirect("/listings");
  }
  res.render("auth/signup.ejs", { errorMsg: null });
});

// Signup Handler (always assigns 'user' role)
router.post(
  "/signup",
  asyncWrap(async (req, res) => {
    const username =
      typeof req.body?.username === "string"
        ? req.body.username.trim().toLowerCase()
        : "";
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (username.length < 3 || username.length > 30) {
      return res.status(400).render("auth/signup.ejs", {
        errorMsg: "Username must be between 3 and 30 characters.",
      });
    }
    if (!email.includes("@")) {
      return res.status(400).render("auth/signup.ejs", {
        errorMsg: "Please enter a valid email address.",
      });
    }
    if (password.length < 6) {
      return res.status(400).render("auth/signup.ejs", {
        errorMsg: "Password must be at least 6 characters long.",
      });
    }

    const existing = await User.findOne({
      $or: [{ username }, { email }],
    });
    if (existing) {
      return res.status(409).render("auth/signup.ejs", {
        errorMsg: "An account with that username or email already exists.",
      });
    }

    const user = new User({
      username,
      email,
      passwordHash: User.hashPassword(password),
      role: "user",
    });
    await user.save();

    req.session.userId = user._id.toString();
    req.flash?.("success", `Welcome to Wanderlust, ${user.username}!`);
    res.redirect("/listings");
  })
);

// Logout Handler
router.post("/logout", (req, res) => {
  if (req.session) {
    delete req.session.userId;
    delete req.session.returnTo;
  }
  req.flash?.("success", "You have been logged out.");
  res.redirect("/");
});

module.exports = router;
