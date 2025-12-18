import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Linking, Image } from 'react-native';
import {
  Text,
  Card,
  Button,
  useTheme,
  Avatar,
  Divider,
  List,
  ActivityIndicator,
} from 'react-native-paper';
import * as WebBrowser from 'expo-web-browser';

import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { spacing } from '../theme';

export function AccountScreen() {
  const theme = useTheme();
  const { user, subscription, signOut, hasActiveSubscription } = useAuth();
  
  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [isLoadingPortal, setIsLoadingPortal] = useState(false);

  const handleSubscribe = async (plan: 'monthly' | 'yearly') => {
    try {
      setIsLoadingCheckout(true);
      const { checkout_url } = await api.createCheckoutSession(plan);
      await WebBrowser.openBrowserAsync(checkout_url);
    } catch (error) {
      console.error('Checkout failed:', error);
    } finally {
      setIsLoadingCheckout(false);
    }
  };

  const handleManageSubscription = async () => {
    try {
      setIsLoadingPortal(true);
      const { portal_url } = await api.getBillingPortal();
      await WebBrowser.openBrowserAsync(portal_url);
    } catch (error) {
      console.error('Portal failed:', error);
    } finally {
      setIsLoadingPortal(false);
    }
  };

  const getStatusColor = () => {
    switch (subscription?.status) {
      case 'active':
        return theme.colors.primary;
      case 'past_due':
        return theme.colors.warning;
      case 'canceled':
        return theme.colors.error;
      default:
        return theme.colors.onSurfaceVariant;
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Profile Card */}
      <Card style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Card.Content style={styles.profileContent}>
          {user?.picture ? (
            <Avatar.Image size={80} source={{ uri: user.picture }} />
          ) : (
            <Avatar.Text size={80} label={user?.name?.[0] || user?.email?.[0] || '?'} />
          )}
          <View style={styles.profileInfo}>
            <Text variant="headlineSmall">{user?.name || 'User'}</Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {user?.email}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Subscription Card */}
      <Card style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Subscription
          </Text>
          
          <View style={styles.subscriptionStatus}>
            <View style={styles.statusRow}>
              <Text variant="bodyLarge">Status:</Text>
              <Text
                variant="bodyLarge"
                style={{ color: getStatusColor(), fontWeight: 'bold' }}
              >
                {subscription?.status || 'Inactive'}
              </Text>
            </View>
            {subscription?.plan && (
              <View style={styles.statusRow}>
                <Text variant="bodyLarge">Plan:</Text>
                <Text variant="bodyLarge" style={{ textTransform: 'capitalize' }}>
                  {subscription.plan}
                </Text>
              </View>
            )}
          </View>

          <Divider style={styles.divider} />

          {hasActiveSubscription ? (
            <Button
              mode="outlined"
              onPress={handleManageSubscription}
              loading={isLoadingPortal}
              disabled={isLoadingPortal}
              icon="credit-card-settings"
            >
              Manage Subscription
            </Button>
          ) : (
            <View style={styles.plansContainer}>
              <Text variant="titleMedium" style={styles.plansTitle}>
                Choose a Plan
              </Text>
              
              <View style={styles.planCards}>
                <Card
                  style={[styles.planCard, { borderColor: theme.colors.outline }]}
                  mode="outlined"
                >
                  <Card.Content style={styles.planCardContent}>
                    <Text variant="titleLarge" style={{ color: theme.colors.primary }}>
                      Monthly
                    </Text>
                    <Text variant="headlineMedium">$12</Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      per month
                    </Text>
                    <Button
                      mode="contained"
                      onPress={() => handleSubscribe('monthly')}
                      loading={isLoadingCheckout}
                      disabled={isLoadingCheckout}
                      style={styles.planButton}
                    >
                      Subscribe
                    </Button>
                  </Card.Content>
                </Card>

                <Card
                  style={[
                    styles.planCard,
                    { borderColor: theme.colors.primary, borderWidth: 2 },
                  ]}
                  mode="outlined"
                >
                  <Card.Content style={styles.planCardContent}>
                    <View style={styles.saveBadge}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onPrimary }}>
                        SAVE 58%
                      </Text>
                    </View>
                    <Text variant="titleLarge" style={{ color: theme.colors.primary }}>
                      Yearly
                    </Text>
                    <Text variant="headlineMedium">$60</Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      $5/month billed yearly
                    </Text>
                    <Button
                      mode="contained"
                      onPress={() => handleSubscribe('yearly')}
                      loading={isLoadingCheckout}
                      disabled={isLoadingCheckout}
                      style={styles.planButton}
                    >
                      Subscribe
                    </Button>
                  </Card.Content>
                </Card>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Settings */}
      <Card style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Settings
          </Text>
          
          <List.Item
            title="Privacy Policy"
            left={(props) => <List.Icon {...props} icon="shield-account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Linking.openURL('https://audwiz.app/privacy')}
          />
          <List.Item
            title="Terms of Service"
            left={(props) => <List.Icon {...props} icon="file-document" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Linking.openURL('https://audwiz.app/terms')}
          />
          <List.Item
            title="Support"
            left={(props) => <List.Icon {...props} icon="help-circle" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Linking.openURL('mailto:support@audwiz.app')}
          />
        </Card.Content>
      </Card>

      {/* Sign Out */}
      <Button
        mode="outlined"
        onPress={signOut}
        icon="logout"
        style={styles.signOutButton}
        textColor={theme.colors.error}
      >
        Sign Out
      </Button>

      <Text
        variant="bodySmall"
        style={[styles.version, { color: theme.colors.onSurfaceVariant }]}
      >
        AudWiz v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: 16,
  },
  cardTitle: {
    marginBottom: spacing.md,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  subscriptionStatus: {
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  divider: {
    marginVertical: spacing.md,
  },
  plansContainer: {
    marginTop: spacing.sm,
  },
  plansTitle: {
    marginBottom: spacing.md,
  },
  planCards: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  planCard: {
    flex: 1,
    borderRadius: 12,
  },
  planCardContent: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  saveBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#ff7eb3',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  planButton: {
    marginTop: spacing.md,
    width: '100%',
  },
  signOutButton: {
    marginTop: spacing.lg,
  },
  version: {
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});

