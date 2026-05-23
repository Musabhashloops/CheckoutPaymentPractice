import { Platform } from 'react-native';

// For Android emulator, 10.0.2.2 maps to the host machine's localhost (3000)
// For iOS simulator, localhost maps to localhost (3000)
const BASE_URL = Platform.OS === 'android' 
  ? 'http://10.0.2.2:3000/api/payments' 
  : 'http://localhost:3000/api/payments';

export interface CustomerInfo {
  email: string;
  name: string;
}

export interface PaymentSessionResponse {
  id: string;
  payment_session_secret: string;
}

export interface SubmitPaymentResponse {
  success: boolean;
  paymentSessionSubmissionResult?: {
    id: string;
    type: string;
    status: string;
    action?: {
      type: string;
      url?: string;
    };
    declineReason?: string;
  };
  error?: string;
}

export interface VerifyPaymentResponse {
  id: string;
  status: string;
  approved: boolean;
  amount: number;
  currency: string;
  reference: string;
  response_summary: string;
}

class PaymentService {
  /**
   * Request backend to create a Checkout.com payment session
   */
  async createPaymentSession(
    amount: number,
    currency: string,
    customer: CustomerInfo
  ): Promise<PaymentSessionResponse> {
    try {
      const reference = `RN_ORD_${Date.now()}`;
      console.log('PaymentService - Requesting payment session creation to backend:', reference);
      
      const response = await fetch(`${BASE_URL}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          currency,
          reference,
          customer,
          // Billing is required by Checkout.com API
          billing: {
            address: {
              address_line1: '123 Main Street',
              city: 'New York',
              state: 'NY',
              zip: '10001',
              country: 'US',
            },
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status} failed to create session`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('PaymentService - createPaymentSession error:', error.message);
      throw error;
    }
  }

  /**
   * Submit payment session data to backend for Checkout.com submission.
   * This matches the handleSubmit callback signature of CheckoutProvider.
   */
  async submitPaymentSession(
    sessionId: string,
    sessionData: string
  ): Promise<SubmitPaymentResponse> {
    try {
      console.log('PaymentService - Sending sessionData to backend for submission:', sessionId);
      
      const response = await fetch(`${BASE_URL}/session/${sessionId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_data: sessionData,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status} submission failed`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('PaymentService - submitPaymentSession error:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Query server-side to verify final payment authorization state.
   */
  async verifyPayment(paymentId: string): Promise<VerifyPaymentResponse> {
    try {
      console.log('PaymentService - Verifying payment ID:', paymentId);
      
      const response = await fetch(`${BASE_URL}/verify/${paymentId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status} verification failed`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('PaymentService - verifyPayment error:', error.message);
      throw error;
    }
  }
}

export const paymentService = new PaymentService();
