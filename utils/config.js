const config = {
  port: Number(process.env.PORT) || 8080,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/wanderlust",
  sessionSecret: process.env.SESSION_SECRET || "wonderlust-dev-secret",
  nodeEnv: process.env.NODE_ENV || "development",
};

module.exports = config;
