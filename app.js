require('dotenv').config();

const path = require('path');
const express = require('express');
const morgan = require('morgan');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const connectDatabase = require('./config/database');
const attachLocals = require('./middleware/flash');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Validate essential environment variables early
if (!process.env.MONGODB_URI) {
  console.error('Error: MONGODB_URI environment variable is missing.');
  process.exit(1);
}
if (!process.env.SESSION_SECRET) {
  console.error('Error: SESSION_SECRET environment variable is missing.');
  process.exit(1);
}
if (!process.env.ENCRYPTION_KEY || !/^[0-9a-fA-F]{64}$/.test(process.env.ENCRYPTION_KEY)) {
  console.error('Error: ENCRYPTION_KEY must be a 64-character hex string (32 bytes).');
  process.exit(1);
}

// Trust reverse proxy (Render, Railway, etc.) so secure cookies work over HTTPS
if (isProduction) {
  app.set('trust proxy', 1);
}

// View engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Core middleware
app.use(morgan(isProduction ? 'combined' : 'dev'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session middleware backed by MongoDB (connect-mongo)
app.use(
  session({
    name: 'inventory.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: 'sessions',
      ttl: 60 * 60 * 2 // 2 hours
    }),
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 2 // 2 hours
    }
  })
);

// Expose flash messages and currentUser to all EJS views
app.use(attachLocals);

// Ensure MongoDB is connected on serverless environments (e.g., Vercel)
app.use(async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

// Root route
app.get('/', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/auth/login');
});

// Application routes
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/products', productRoutes);
app.use('/categories', categoryRoutes);
app.use('/suppliers', supplierRoutes);
app.use('/users', userRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page Not Found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).render('errors/500', {
    title: 'Server Error',
    errorMessage: isProduction ? 'Something went wrong. Please try again later.' : err.message
  });
});

// Connect to MongoDB and start server
async function startServer() {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`Inventory Management System running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
