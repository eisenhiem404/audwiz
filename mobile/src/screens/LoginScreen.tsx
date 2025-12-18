import React, { useState } from 'react';
import { View, StyleSheet, Alert, Platform } from 'react-native';
import { Text, Button, useTheme, TextInput } from 'react-native-paper';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';

import { useAuth } from '../context/AuthContext';
import { spacing } from '../theme';

WebBrowser.maybeCompleteAuthSession();

// Get Google Client ID from config
const GOOGLE_WEB_CLIENT_ID = Constants.expoConfig?.extra?.googleWebClientId || '';
const GOOGLE_ANDROID_CLIENT_ID = Constants.expoConfig?.extra?.googleAndroidClientId || '';
const GOOGLE_IOS_CLIENT_ID = Constants.expoConfig?.extra?.googleIosClientId || '';

// Dev mode - set to true to bypass Google auth for testing
const DEV_MODE = __DEV__ && !GOOGLE_WEB_CLIENT_ID;

export function LoginScreen() {
  const theme = useTheme();
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devEmail, setDevEmail] = useState('');

  // Show redirect URI for configuration help
  const redirectUri = makeRedirectUri({
    scheme: 'audwiz',
    path: 'auth',
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    scopes: ['profile', 'email'],
    redirectUri,
  });

  React.useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      if (authentication?.accessToken) {
        handleGoogleSignIn(authentication.accessToken);
      }
    } else if (response?.type === 'error') {
      setError('Google sign in failed. Check console for redirect URI.');
      console.log('=== GOOGLE AUTH ERROR ===');
      console.log('Redirect URI to add in Google Cloud Console:', redirectUri);
      console.log('Error:', response.error);
    }
  }, [response]);

  const handleGoogleSignIn = async (accessToken: string) => {
    try {
      setIsLoading(true);
      setError(null);
      // For now, we'll use access token (backend needs update to handle this)
      await signIn(accessToken);
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Dev mode sign in - bypasses Google for local testing
  const handleDevSignIn = async () => {
    if (!devEmail || !devEmail.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      // Create a mock token for dev mode
      await signIn(`dev_token_${devEmail}`);
    } catch (err: any) {
      setError(err.message || 'Dev sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  const showRedirectUri = () => {
    Alert.alert(
      'Google OAuth Setup Required',
      `Add this redirect URI to Google Cloud Console:\n\n${redirectUri}\n\nAlso add:\nhttps://auth.expo.io/@YOUR_EXPO_USERNAME/audwiz`,
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Background gradient effect */}
      <View style={[styles.gradientTop, { backgroundColor: theme.colors.primary }]} />
      <View style={[styles.gradientBottom, { backgroundColor: theme.colors.secondary }]} />

      <View style={styles.content}>
        {/* Logo and branding */}
        <View style={styles.brandingContainer}>
          <View style={[styles.logoContainer, { backgroundColor: theme.colors.primaryContainer }]}>
            <Text style={[styles.logoText, { color: theme.colors.primary }]}>A</Text>
          </View>
          <Text variant="displaySmall" style={[styles.title, { color: theme.colors.onBackground }]}>
            AudWiz
          </Text>
          <Text
            variant="bodyLarge"
            style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            Transform your voice into perfect messages
          </Text>
        </View>

        {/* Features */}
        <View style={styles.featuresContainer}>
          <FeatureItem
            icon="🎙️"
            title="Voice to Text"
            description="Speak naturally, we'll transcribe"
          />
          <FeatureItem
            icon="✨"
            title="AI-Powered"
            description="Smart context detection"
          />
          <FeatureItem
            icon="🌍"
            title="Multilingual"
            description="30+ languages supported"
          />
        </View>

        {/* Sign in section */}
        <View style={styles.authContainer}>
          {error && (
            <Text
              variant="bodySmall"
              style={[styles.error, { color: theme.colors.error }]}
            >
              {error}
            </Text>
          )}

          {DEV_MODE ? (
            // Dev mode - email input for testing
            <View>
              <Text variant="labelMedium" style={[styles.devModeLabel, { color: theme.colors.warning }]}>
                🛠️ DEV MODE - Google OAuth not configured
              </Text>
              <TextInput
                mode="outlined"
                label="Test Email"
                value={devEmail}
                onChangeText={setDevEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.devInput}
              />
              <Button
                mode="contained"
                onPress={handleDevSignIn}
                loading={isLoading}
                disabled={isLoading}
                style={styles.signInButton}
                contentStyle={styles.signInButtonContent}
              >
                Continue (Dev Mode)
              </Button>
              <Button
                mode="text"
                onPress={showRedirectUri}
                style={styles.helpButton}
              >
                How to setup Google OAuth?
              </Button>
            </View>
          ) : (
            // Production mode - Google Sign In
            <View>
              <Button
                mode="contained"
                onPress={() => promptAsync()}
                disabled={!request || isLoading}
                loading={isLoading}
                icon="google"
                style={styles.signInButton}
                contentStyle={styles.signInButtonContent}
              >
                Continue with Google
              </Button>
              {!GOOGLE_WEB_CLIENT_ID && (
                <Button
                  mode="text"
                  onPress={showRedirectUri}
                  style={styles.helpButton}
                >
                  OAuth not working? Tap for help
                </Button>
              )}
            </View>
          )}

          <Text
            variant="bodySmall"
            style={[styles.terms, { color: theme.colors.onSurfaceVariant }]}
          >
            By continuing, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>
      </View>
    </View>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.featureItem}>
      <Text style={styles.featureIcon}>{icon}</Text>
      <View style={styles.featureText}>
        <Text variant="titleSmall">{title}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientTop: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.1,
  },
  gradientBottom: {
    position: 'absolute',
    bottom: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.1,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  brandingContainer: {
    alignItems: 'center',
    marginTop: spacing.xxl * 2,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  logoText: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  title: {
    fontWeight: 'bold',
    marginBottom: spacing.sm,
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 280,
  },
  featuresContainer: {
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
  },
  featureIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  featureText: {
    flex: 1,
  },
  authContainer: {
    marginBottom: spacing.xxl,
  },
  error: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  devModeLabel: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  devInput: {
    marginBottom: spacing.md,
  },
  signInButton: {
    borderRadius: 12,
  },
  signInButtonContent: {
    height: 52,
  },
  helpButton: {
    marginTop: spacing.sm,
  },
  terms: {
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
