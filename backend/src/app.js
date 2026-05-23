require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for frontend requests (React Native app)
app.use(cors());

// Configure JSON body parser to capture rawBody for webhook validation
app.use(
  express.json({
    verify: (req, res, buf) => {
      // Store raw body buffer for HMAC SHA-256 signature verification
      if (req.originalUrl.endsWith('/webhook')) {
        req.rawBody = buf;
      }
    }
  })
);

// URL-encoded body parser
app.use(express.urlencoded({ extended: true }));

// Log requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Mount payment routes
const paymentRoutes = require('./routes/paymentRoutes');
app.use('/api/payments', paymentRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).send('Checkout.com Express Backend is running! Use /api/payments/webhook for webhooks.');
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Checkout.com Express backend is healthy' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.message);
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`Checkout.com Secure Backend running on port ${PORT}`);
  console.log(`Environment: ${process.env.CHECKOUT_API_URL.includes('sandbox') ? 'Sandbox' : 'Production'}`);
});
