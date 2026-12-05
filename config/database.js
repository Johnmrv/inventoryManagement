const mongoose = require('mongoose');

let cachedPromise = null;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }

  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(mongoUri)
      .then((m) => {
        console.log(`Connected to MongoDB: ${m.connection.host}/${m.connection.name}`);
        return m.connection;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  return cachedPromise;
}

module.exports = connectDatabase;
