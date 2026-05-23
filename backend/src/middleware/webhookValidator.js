const crypto = require('crypto');

/**
 * Middleware to validate webhook signatures from Checkout.com.
 * Requires the raw body of the request to be stored in req.rawBody.
 */
function validateWebhookSignature(req, res, next) {
  const signature = req.headers['cko-signature'];
  const authHeader = req.headers['authorization'];
  const webhookSecret = process.env.CHECKOUT_WEBHOOK_SIGNATURE_KEY;
  const expectedAuthKey = process.env.CHECKOUT_WEBHOOK_AUTH_KEY;

  // Validate Authorization Header if configured
  if (expectedAuthKey && expectedAuthKey !== 'wh_auth_xxxxxx') {
    if (!authHeader) {
      console.warn('Webhook Validation Warning: Authorization header is missing');
      return res.status(401).json({ error: 'Authorization header missing' });
    }
    if (authHeader !== expectedAuthKey) {
      console.error('Webhook Validation Error: Authorization header mismatch');
      return res.status(401).json({ error: 'Invalid authorization key' });
    }
    console.log('Webhook authorization key validated successfully.');
  }

  if (!signature) {
    console.warn('Webhook Validation Warning: cko-signature header is missing');
    return res.status(401).json({ error: 'Signature header missing' });
  }

  if (!webhookSecret || webhookSecret === 'wh_sig_mockkey12345') {
    console.warn('Webhook Validation Bypass: webhook signature key is not configured or is a placeholder.');
    return next(); // Bypass in sandbox/dev if not set
  }

  if (!req.rawBody) {
    console.error('Webhook Validation Error: Raw body not available. Ensure rawBody middleware is configured.');
    return res.status(500).json({ error: 'Internal server error: rawBody not available' });
  }

  try {
    const hmac = crypto.createHmac('sha256', webhookSecret);
    const digest = hmac.update(req.rawBody).digest('hex');

    // Secure comparison using timingSafeEqual to avoid timing attacks
    const signatureBuffer = Buffer.from(signature, 'hex');
    const digestBuffer = Buffer.from(digest, 'hex');

    if (
      signatureBuffer.length === digestBuffer.length &&
      crypto.timingSafeEqual(signatureBuffer, digestBuffer)
    ) {
      console.log('Webhook signature validated successfully.');
      return next();
    } else {
      console.error('Webhook Validation Error: Signature mismatch');
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }
  } catch (error) {
    console.error('Webhook Validation Exception:', error.message);
    return res.status(401).json({ error: 'Webhook signature validation failed' });
  }
}

module.exports = {
  validateWebhookSignature
};
