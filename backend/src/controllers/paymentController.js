const checkoutService = require('../services/checkoutService');

class PaymentController {
  /**
   * Create a payment session (called by frontend to initiate payment flow)
   */
  async createSession(req, res) {
    try {
      const { amount, currency, reference, customer, billing } = req.body;

      // Basic validation
      if (!amount || !currency || !reference || !customer || !customer.email) {
        return res.status(400).json({ error: 'Missing required parameters: amount, currency, reference, and customer.email are required.' });
      }

      const session = await checkoutService.createPaymentSession(
        amount,
        currency,
        reference,
        customer,
        billing
      );

      console.log('PaymentController - Session created successfully:', session.id);
      return res.status(200).json({
        id: session.id,
        payment_session_secret: session.payment_session_secret
      });
    } catch (error) {
      console.error('PaymentController - Error in createSession:', error.message);
      return res.status(error.status || 500).json(error.details || { error: error.message });
    }
  }

  /**
   * Submit payment session (called by frontend's handleSubmit SDK callback)
   */
  async submitSession(req, res) {
    try {
      const { id } = req.params;
      const { session_data } = req.body;

      if (!session_data) {
        return res.status(400).json({ error: 'Missing session_data in request body' });
      }

      console.log(`PaymentController - Submitting session ${id}`);
      let result;
      try {
        result = await checkoutService.submitPaymentSession(id, session_data);
      } catch (error) {
        // Handle API failures, which could be payment declines
        if (error.status === 422 && error.details) {
          console.log('PaymentController - Payment declined by Checkout.com API (422):', error.details);
          const details = error.details;
          return res.status(200).json({
            success: true, // We successfully communicated, returning result
            paymentSessionSubmissionResult: {
              id: details.id || details.payment_id || '',
              type: details.source ? details.source.type : 'card',
              status: 'Declined',
              declineReason: details.response_summary || details.response_code || 'Declined'
            }
          });
        }
        throw error;
      }

      console.log('PaymentController - Submit session API response:', JSON.stringify(result, null, 2));

      // Parse the response into the format expected by React Native SDK
      const submissionResult = {
        id: result.id || '',
        type: result.source ? result.source.type : 'card',
        status: result.status || 'Declined'
      };

      // Handle 3DS or redirection action
      if (result._links && result._links.redirect) {
        submissionResult.action = {
          type: 'redirect',
          url: result._links.redirect.href
        };
        submissionResult.status = 'Pending';
      }

      // Handle declines within successful response codes (if any)
      if (result.approved === false) {
        submissionResult.status = 'Declined';
        submissionResult.declineReason = result.response_summary || 'Declined';
      }

      return res.status(200).json({
        success: true,
        paymentSessionSubmissionResult: submissionResult
      });
    } catch (error) {
      console.error('PaymentController - Error in submitSession:', error.message);
      return res.status(200).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Verify payment status (polling or manual verification)
   */
  async verifyPayment(req, res) {
    try {
      const { id } = req.params;
      const paymentDetails = await checkoutService.getPaymentDetails(id);
      
      console.log(`PaymentController - Verified payment status for ${id}:`, paymentDetails.status);
      return res.status(200).json({
        id: paymentDetails.id,
        status: paymentDetails.status,
        approved: paymentDetails.approved,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        reference: paymentDetails.reference,
        response_summary: paymentDetails.response_summary
      });
    } catch (error) {
      console.error('PaymentController - Error in verifyPayment:', error.message);
      return res.status(error.status || 500).json(error.details || { error: error.message });
    }
  }

  /**
   * Process a direct card payment with token (e.g. Card Component fallback tokenization)
   */
  async chargeToken(req, res) {
    try {
      const { token, amount, currency, reference, customer } = req.body;

      if (!token || !amount || !currency || !reference || !customer || !customer.email) {
        return res.status(400).json({ error: 'Missing required parameters: token, amount, currency, reference, customer are required.' });
      }

      const payment = await checkoutService.createPaymentWithToken(
        token,
        amount,
        currency,
        reference,
        customer
      );

      console.log('PaymentController - Token charge payment outcome:', payment.status);
      return res.status(200).json(payment);
    } catch (error) {
      console.error('PaymentController - Error in chargeToken:', error.message);
      return res.status(error.status || 500).json(error.details || { error: error.message });
    }
  }

  /**
   * Handle webhook notifications from Checkout.com
   */
  async handleWebhook(req, res) {
    try {
      const event = req.body;
      console.log('PaymentController - Webhook Event Received:', event.type, 'Event ID:', event.id);

      // Handle specific webhook events
      switch (event.type) {
        case 'payment_approved':
          console.log(`Payment approved for reference ${event.data.reference}, payment ID: ${event.data.id}`);
          // TODO: Update order status in your database
          break;
        case 'payment_captured':
          console.log(`Payment captured for payment ID: ${event.data.id}`);
          // TODO: Process order fulfilment
          break;
        case 'payment_declined':
          console.log(`Payment declined for payment ID: ${event.data.id}. Reason: ${event.data.response_summary}`);
          // TODO: Mark order as failed
          break;
        case 'payment_canceled':
          console.log(`Payment canceled for payment ID: ${event.data.id}`);
          break;
        default:
          console.log('Unhandled event type:', event.type);
      }

      return res.status(200).json({ message: 'Event processed' });
    } catch (error) {
      console.error('PaymentController - Error in handleWebhook:', error.message);
      return res.status(500).send('Webhook processing failed');
    }
  }
}

module.exports = new PaymentController();
