const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { validateWebhookSignature } = require('../middleware/webhookValidator');

// Create payment session for Flow SDK initialization
router.post('/session', paymentController.createSession.bind(paymentController));

// Submit the payment session token/sessionData from client
router.post('/session/:id/submit', paymentController.submitSession.bind(paymentController));

// Verify a payment by ID (server-side check)
router.get('/verify/:id', paymentController.verifyPayment.bind(paymentController));

// Alternative: Charge a token directly (e.g. Card tokenization fallback)
router.post('/charge-token', paymentController.chargeToken.bind(paymentController));

// Webhook endpoint (validated with cko-signature)
router.post('/webhook', validateWebhookSignature, paymentController.handleWebhook.bind(paymentController));

module.exports = router;
