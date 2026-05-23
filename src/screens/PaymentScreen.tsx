import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { CheckoutProvider, useCheckout } from '../providers/CheckoutProvider';
import { PaymentForm } from '../components/PaymentForm';

// Dummy Order Information
const PRODUCT_INFO = {
  title: 'Titanium Mechanical Keyboard',
  description: 'Hot-swappable, 75% layout, wireless mechanical keyboard with custom linear switches.',
  priceString: '$159.00',
  priceCents: 15900, // Checkout.com uses minor units (cents)
  currency: 'USD',
};

const PaymentScreenContent: React.FC = () => {
  const {
    paymentSession,
    isLoading,
    error,
    successPaymentId,
    initializeSession,
    resetPaymentState,
  } = useCheckout();

  // Customer details input state
  const [customerName, setCustomerName] = useState('John Doe');
  const [customerEmail, setCustomerEmail] = useState('john.doe@example.com');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const validateInputs = () => {
    let isValid = true;
    if (!customerName.trim()) {
      setNameError('Name is required');
      isValid = false;
    } else {
      setNameError(null);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!customerEmail.trim()) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!emailRegex.test(customerEmail)) {
      setEmailError('Enter a valid email address');
      isValid = false;
    } else {
      setEmailError(null);
    }

    return isValid;
  };

  const handleStartCheckout = async () => {
    if (!validateInputs()) return;

    await initializeSession(PRODUCT_INFO.priceCents, PRODUCT_INFO.currency, {
      name: customerName,
      email: customerEmail,
    });
  };

  // 1. Success Screen State
  if (successPaymentId) {
    return (
      <View style={styles.stateContainer}>
        <View style={styles.successIconBadge}>
          <Text style={styles.successCheckmark}>✓</Text>
        </View>
        <Text style={styles.successTitle}>Payment Successful!</Text>
        <Text style={styles.successDescription}>
          Thank you for your purchase. Your payment was captured and processed securely.
        </Text>
        
        <View style={styles.receiptContainer}>
          <Text style={styles.receiptLabel}>Transaction Reference</Text>
          <Text style={styles.receiptValue}>{successPaymentId}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.receiptRow}>
            <Text style={styles.receiptRowLabel}>Product</Text>
            <Text style={styles.receiptRowValue}>{PRODUCT_INFO.title}</Text>
          </View>
          <View style={styles.receiptRow}>
            <Text style={styles.receiptRowLabel}>Amount Paid</Text>
            <Text style={styles.receiptRowValue}>{PRODUCT_INFO.priceString}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.primaryButton} onPress={resetPaymentState}>
          <Text style={styles.primaryButtonText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 2. Normal Checkout State
  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Checkout</Text>
        <Text style={styles.headerSubtitle}>Complete your premium order</Text>
      </View>

      {/* Order Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryBadgeText}>ORDER #9048</Text>
        </View>
        <Text style={styles.productTitle}>{PRODUCT_INFO.title}</Text>
        <Text style={styles.productDesc}>{PRODUCT_INFO.description}</Text>
        
        <View style={styles.divider} />
        
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Grand Total</Text>
          <Text style={styles.priceValue}>{PRODUCT_INFO.priceString}</Text>
        </View>
      </View>

      {/* Session Flow Condition */}
      {!paymentSession ? (
        // 2a. Pre-checkout customer info input form
        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>Customer Details</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={[styles.input, nameError ? styles.inputError : null]}
              placeholder="e.g. John Doe"
              placeholderTextColor="#64748B"
              value={customerName}
              onChangeText={(text) => {
                setCustomerName(text);
                if (text) setNameError(null);
              }}
            />
            {nameError && <Text style={styles.errorText}>{nameError}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={[styles.input, emailError ? styles.inputError : null]}
              placeholder="e.g. john@example.com"
              placeholderTextColor="#64748B"
              keyboardType="email-address"
              autoCapitalize="none"
              value={customerEmail}
              onChangeText={(text) => {
                setCustomerEmail(text);
                if (text) setEmailError(null);
              }}
            />
            {emailError && <Text style={styles.errorText}>{emailError}</Text>}
          </View>

          <TouchableOpacity 
            style={[styles.primaryButton, isLoading && styles.disabledButton]} 
            onPress={handleStartCheckout}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryButtonText}>Proceed to Payment</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        // 2b. Active Checkout payment forms (Card & Google Pay)
        <View style={styles.paymentContainer}>
          <View style={styles.paymentHeader}>
            <Text style={styles.sectionTitle}>Payment Details</Text>
            <TouchableOpacity onPress={resetPaymentState} disabled={isLoading}>
              <Text style={styles.changeDetailsLink}>Change details</Text>
            </TouchableOpacity>
          </View>
          
          {/* Payment form wrapping both tab systems */}
          <PaymentForm />
        </View>
      )}

      {/* Basic Error screen fallback for initialization issues */}
      {error && !paymentSession && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Error Initializing Checkout</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={resetPaymentState}>
            <Text style={styles.retryButtonText}>Clear & Try Again</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

// Root Component wrapping in provider
export const PaymentScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.rootContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <CheckoutProvider>
          <PaymentScreenContent />
        </CheckoutProvider>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#0F172A', // Slate 900
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  summaryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#312E81',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 12,
  },
  summaryBadgeText: {
    color: '#E0E7FF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  productTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  productDesc: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#818CF8', // Bright indigo
  },
  formContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#F8FAFC',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#F87171',
    fontSize: 12,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  disabledButton: {
    backgroundColor: '#475569',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  paymentContainer: {
    marginTop: 10,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  changeDetailsLink: {
    color: '#818CF8',
    fontSize: 13,
    fontWeight: '600',
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#0F172A',
  },
  successIconBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#064E3B',
    borderColor: '#10B981',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successCheckmark: {
    color: '#10B981',
    fontSize: 40,
    fontWeight: '800',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F8FAFC',
    marginBottom: 12,
  },
  successDescription: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  receiptContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 20,
    width: '100%',
    marginBottom: 30,
  },
  receiptLabel: {
    fontSize: 11,
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  receiptValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
    marginTop: 4,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 6,
  },
  receiptRowLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },
  receiptRowValue: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#451A20',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    alignItems: 'center',
  },
  errorTitle: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 6,
  },
  retryButton: {
    marginTop: 12,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
});
