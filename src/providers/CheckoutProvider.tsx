import React, { createContext, useContext, useState, useCallback } from 'react';
import { ActivityIndicator, View, StyleSheet, Text } from 'react-native';
import {
  CheckoutProvider as SDKCheckoutProvider,
  Locale,
  CheckoutConfiguration,
} from '@checkout.com/checkout-react-native-components';
import { paymentService, CustomerInfo, PaymentSessionResponse } from '../services/paymentService';

// Default configuration for Checkout.com SDK
const DEFAULT_CONFIG: CheckoutConfiguration = {
  publicKey: 'pk_sbox_kltrobkyegdcigk2uzchsdmaoar', // Must match CHECKOUT_PUBLIC_KEY in backend/.env
  environment: 'sandbox',
  locale: Locale.en_GB,
  style: {
    colorTokens: {
      primary: '#6366F1',        // Vibrant Indigo
      background: '#0F172A',     // Deep slate dark background
      formBackground: '#1E293B', // Slate gray input container
      border: '#334155',         // Slate border
      formBorder: '#475569',
      outline: '#818CF8',
      error: '#EF4444',          // Vibrant red
      success: '#10B981',        // Vibrant emerald
      disabled: '#475569',
      secondary: '#94A3B8',      // Gray text
      inverse: '#FFFFFF',
    },
    borderButtonRadius: 12,
    borderFormRadius: 10,
  },
};

interface CheckoutContextType {
  paymentSession: PaymentSessionResponse | null;
  isLoading: boolean;
  error: string | null;
  successPaymentId: string | null;
  isCardValid: boolean;
  initializeSession: (amount: number, currency: string, customer: CustomerInfo) => Promise<void>;
  resetPaymentState: () => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const CheckoutContext = createContext<CheckoutContextType | undefined>(undefined);

export const useCheckout = () => {
  const context = useContext(CheckoutContext);
  if (!context) {
    throw new Error('useCheckout must be used within a CheckoutProvider');
  }
  return context;
};

interface CheckoutProviderProps {
  children: React.ReactNode;
  publicKey?: string;
}

export const CheckoutProvider: React.FC<CheckoutProviderProps> = ({ children, publicKey }) => {
  const [paymentSession, setPaymentSession] = useState<PaymentSessionResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successPaymentId, setSuccessPaymentId] = useState<string | null>(null);
  const [isCardValid, setIsCardValid] = useState<boolean>(false);

  // Merge default config with any custom public key
  const sdkConfig: CheckoutConfiguration = {
    ...DEFAULT_CONFIG,
    publicKey: publicKey || DEFAULT_CONFIG.publicKey,
  };

  /**
   * Triggers the backend call to generate a payment session
   */
  const initializeSession = useCallback(async (
    amount: number,
    currency: string,
    customer: CustomerInfo
  ) => {
    setIsLoading(true);
    setError(null);
    setSuccessPaymentId(null);
    try {
      const session = await paymentService.createPaymentSession(amount, currency, customer);
      setPaymentSession(session);
    } catch (err: any) {
      setError(err.message || 'Failed to initialize payment session');
      console.error('CheckoutProvider - Session init failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Reset states to restart the checkout process
   */
  const resetPaymentState = useCallback(() => {
    setPaymentSession(null);
    setIsLoading(false);
    setError(null);
    setSuccessPaymentId(null);
    setIsCardValid(false);
  }, []);

  // Event handlers for Checkout.com Mobile SDK Component Callbacks
  const eventHandlers = {
    onReady: (paymentMethod: string) => {
      console.log('Checkout SDK - Component ready for payment method:', paymentMethod);
    },

    onChange: (paymentMethod: string, isValid: boolean, isAvailable: boolean) => {
      console.log('Checkout SDK - Validation changed:', { paymentMethod, isValid, isAvailable });
      if (paymentMethod === 'Card') {
        setIsCardValid(isValid);
      }
    },

    onSubmit: (paymentMethod: string) => {
      console.log('Checkout SDK - Processing submission initiated by:', paymentMethod);
      setIsLoading(true);
      setError(null);
    },

    onSuccess: (paymentMethod: string, paymentID: string) => {
      console.log('Checkout SDK - Payment success:', { paymentMethod, paymentID });
      setSuccessPaymentId(paymentID);
      setIsLoading(false);
    },

    onError: (checkoutError: any) => {
      console.error('Checkout SDK - Payment error:', checkoutError);
      setError(checkoutError.message || 'An error occurred during payment processing');
      setIsLoading(false);
    },

    // Central SDK callback: submits tokenized payment data to our backend
    handleSubmit: async (sessionData: string) => {
      console.log('Checkout SDK - handleSubmit triggered');
      if (!paymentSession) {
        console.error('CheckoutProvider - Cannot submit without active payment session');
        return { success: false };
      }

      try {
        const response = await paymentService.submitPaymentSession(
          paymentSession.id,
          sessionData
        );
        
        console.log('CheckoutProvider - Backend submission response:', response);

        if (response.success && response.paymentSessionSubmissionResult) {
          // If the backend processed it successfully, we return it to the SDK.
          // The SDK will handle redirects (3DS) or trigger onSuccess automatically.
          return {
            success: true,
            paymentSessionSubmissionResult: response.paymentSessionSubmissionResult,
          };
        } else {
          setError(response.error || 'Server rejected payment submission');
          setIsLoading(false);
          return { success: false };
        }
      } catch (err: any) {
        console.error('CheckoutProvider - submit exception:', err);
        setError(err.message || 'Failed to submit payment details');
        setIsLoading(false);
        return { success: false };
      }
    },
  };

  const contextValue: CheckoutContextType = {
    paymentSession,
    isLoading,
    error,
    successPaymentId,
    isCardValid,
    initializeSession,
    resetPaymentState,
    setIsLoading,
    setError,
  };

  return (
    <CheckoutContext.Provider value={contextValue}>
      {paymentSession ? (
        <SDKCheckoutProvider
          config={sdkConfig}
          paymentSession={paymentSession}
          {...eventHandlers}
        >
          {children}
        </SDKCheckoutProvider>
      ) : (
        // When session is not initialized, expose children but without the SDK provider context.
        // Components inside can check if paymentSession is null and trigger initializeSession.
        children
      )}
    </CheckoutContext.Provider>
  );
};
