const axios = require('axios');

class CheckoutService {
  constructor() {
    this.apiUrl = process.env.CHECKOUT_API_URL || 'https://api.sandbox.checkout.com';
    this.secretKey = process.env.CHECKOUT_SECRET_KEY;
    this.processingChannelId = process.env.CHECKOUT_PROCESSING_CHANNEL_ID;
  }

  getHeaders() {
    return {
      'Authorization': this.secretKey,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Create a Payment Session to initiate the Mobile SDK Flow.
   */
  async createPaymentSession(amount, currency, reference, customer, billing = null) {
    try {
      const url = `${this.apiUrl}/payment-sessions`;
      const payload = {
        amount,
        currency,
        reference,
        customer: {
          email: customer.email,
          name: customer.name
        },
        processing_channel_id: this.processingChannelId,
        // Mobile redirect URLs (app schemes)
        success_url: 'checkoutpractice://success',
        failure_url: 'checkoutpractice://failure'
      };

      // Billing is required by Checkout.com API.
      // Use billing from frontend if provided, otherwise use a safe default.
      payload.billing = billing && billing.address ? billing : {
        address: {
          address_line1: '123 Main Street',
          city: 'New York',
          state: 'NY',
          zip: '10001',
          country: 'US'
        }
      };

      console.log('CheckoutService - Creating Payment Session:', JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, { headers: this.getHeaders() });
      return response.data;
    } catch (error) {
      this.handleError('createPaymentSession', error);
    }
  }

  /**
   * Submit the payment session token/sessionData from the Mobile SDK.
   */
  async submitPaymentSession(sessionId, sessionData) {
    try {
      const url = `${this.apiUrl}/payment-sessions/${sessionId}/submit`;
      const payload = {
        session_data: sessionData
      };

      console.log(`CheckoutService - Submitting Payment Session for ID ${sessionId}`);

      const response = await axios.post(url, payload, { headers: this.getHeaders() });
      return response.data;
    } catch (error) {
      this.handleError('submitPaymentSession', error);
    }
  }

  /**
   * Retrieve payment status and details.
   */
  async getPaymentDetails(paymentId) {
    try {
      const url = `${this.apiUrl}/payments/${paymentId}`;
      const response = await axios.get(url, { headers: this.getHeaders() });
      return response.data;
    } catch (error) {
      this.handleError('getPaymentDetails', error);
    }
  }

  /**
   * Direct token payment (useful for standalone Card components or card saved tokens).
   */
  async createPaymentWithToken(token, amount, currency, reference, customer) {
    try {
      const url = `${this.apiUrl}/payments`;
      const payload = {
        source: {
          type: 'token',
          token: token
        },
        amount,
        currency,
        reference,
        customer: {
          email: customer.email,
          name: customer.name
        },
        processing_channel_id: this.processingChannelId
      };

      console.log('CheckoutService - Charging token:', JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, { headers: this.getHeaders() });
      return response.data;
    } catch (error) {
      this.handleError('createPaymentWithToken', error);
    }
  }

  handleError(action, error) {
    console.error(`CheckoutService - Error in ${action}:`, error.response ? error.response.data : error.message);
    const status = error.response ? error.response.status : 500;
    const details = error.response ? error.response.data : { message: error.message };
    
    const customError = new Error(`Checkout.com API error in ${action}`);
    customError.status = status;
    customError.details = details;
    throw customError;
  }
}

module.exports = new CheckoutService();
