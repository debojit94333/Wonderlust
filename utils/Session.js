const config = require("./config.js");

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const sessionDetails = {
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    expires: new Date(Date.now() + SEVEN_DAYS_MS),
    maxAge: SEVEN_DAYS_MS,
    httpOnly: true,
    sameSite: "lax",
  },
};

module.exports = sessionDetails;
