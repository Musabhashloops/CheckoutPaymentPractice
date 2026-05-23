import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Card, GooglePay, CardRef } from '@checkout.com/checkout-react-native-components';
import { useCheckout } from '../providers/CheckoutProvider';

export const PaymentForm: React.FC = () => {
  const { isLoading, error, isCardValid } = useCheckout();
  const cardRef = useRef<CardRef>(null);
  const [activeTab, setActiveTab] = useState<'card' | 'gpay'>('card');

  const handleCardPay = () => {
    if (cardRef.current && isCardValid) {
      console.log('PaymentForm - Triggering card submit');
      cardRef.current.submit();
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'card' && styles.activeTab]}
          onPress={() => setActiveTab('card')}
          disabled={isLoading}
        >
          <Text style={[styles.tabText, activeTab === 'card' && styles.activeTabText]}>
            💳 Card Payment
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'gpay' && styles.activeTab]}
          onPress={() => setActiveTab('gpay')}
          disabled={isLoading}
        >
          <Text style={[styles.tabText, activeTab === 'gpay' && styles.activeTabText]}>
            🤖 Google Pay
          </Text>
        </TouchableOpacity>
      </View>

      {/* Payment Forms */}
      <View style={styles.formContent}>
        {activeTab === 'card' ? (
          <View style={styles.cardWrapper}>
            <Text style={styles.sectionTitle}>Enter Card Details</Text>
            
            {/* Checkout.com Card Input component */}
            <Card
              ref={cardRef}
              config={{
                showPayButton: false, // Hide default SDK button for custom UX
              }}
              style={styles.sdkCard}
            />

            {/* Custom Pay Button */}
            <TouchableOpacity
              style={[
                styles.payButton,
                (!isCardValid || isLoading) && styles.payButtonDisabled,
              ]}
              onPress={handleCardPay}
              disabled={!isCardValid || isLoading}
            >
              {isLoading ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.payButtonText}>Processing Payment...</Text>
                </View>
              ) : (
                <Text style={styles.payButtonText}>Pay Securely Now</Text>
              )}
            </TouchableOpacity>

            {!isCardValid && !isLoading && (
              <Text style={styles.helperText}>
                Please enter a valid card number, expiry, and CVV to enable payment.
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.gpayWrapper}>
            <Text style={styles.sectionTitle}>Fast Checkout with Google Pay</Text>
            <Text style={styles.gpayDescription}>
              Use your saved cards and shipping addresses directly from your Google Account for quick, secure checkout.
            </Text>
            
            {/* Checkout.com Google Pay Component */}
            {isLoading ? (
              <View style={styles.gpayLoading}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.processingText}>Processing Google Pay transaction...</Text>
              </View>
            ) : (
              <View style={styles.gpayButtonContainer}>
                <GooglePay style={styles.sdkGooglePay} />
              </View>
            )}
          </View>
        )}
      </View>

      {/* Error Message Box */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>⚠️ Payment Error</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  activeTabText: {
    color: '#F8FAFC',
  },
  formContent: {
    minHeight: 180,
  },
  cardWrapper: {
    width: '100%',
  },
  sdkCard: {
    width: '100%',
    marginVertical: 10,
    minHeight: 120,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  payButton: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  payButtonDisabled: {
    backgroundColor: '#475569',
    shadowOpacity: 0,
    elevation: 0,
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  helperText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
  gpayWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  gpayDescription: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  gpayButtonContainer: {
    width: '100%',
    height: 50,
  },
  sdkGooglePay: {
    width: '100%',
    height: '100%',
  },
  gpayLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  processingText: {
    color: '#94A3B8',
    marginTop: 10,
    fontSize: 14,
  },
  errorContainer: {
    backgroundColor: '#451A20',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 20,
  },
  errorTitle: {
    color: '#FCA5A5',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 4,
  },
  errorText: {
    color: '#FECDD3',
    fontSize: 13,
    lineHeight: 18,
  },
});
