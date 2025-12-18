import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import { Platform } from 'react-native';

// Get API URL from config - use your computer's IP for physical device testing
const getApiUrl = () => {
  const configUrl = Constants.expoConfig?.extra?.apiUrl;
  if (configUrl) return configUrl;
  
  // Default URLs for different platforms
  if (Platform.OS === 'android') {
    // Android emulator uses 10.0.2.2 to access host machine
    // For physical device, use your computer's local IP
    return 'http://192.168.29.25:8000';
  }
  // iOS simulator and web can use localhost
  return 'http://localhost:8000';
};

const API_BASE_URL = getApiUrl();

// Storage keys
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';
const SUBSCRIPTION_KEY = 'subscription_data';

class ApiService {
  private token: string | null = null;

  async init() {
    this.token = await AsyncStorage.getItem(TOKEN_KEY);
  }

  async setToken(token: string) {
    this.token = token;
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }

  async clearToken() {
    this.token = null;
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    await AsyncStorage.removeItem(SUBSCRIPTION_KEY);
  }

  async getStoredUser() {
    const userData = await AsyncStorage.getItem(USER_KEY);
    const subscriptionData = await AsyncStorage.getItem(SUBSCRIPTION_KEY);
    if (userData) {
      return {
        user: JSON.parse(userData),
        subscription: subscriptionData ? JSON.parse(subscriptionData) : null,
      };
    }
    return null;
  }

  async saveUserData(user: any, subscription: any) {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    await AsyncStorage.setItem(SUBSCRIPTION_KEY, JSON.stringify(subscription));
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async googleAuth(idToken: string) {
    const response = await this.request<{
      access_token: string;
      user: { id: string; email: string; name: string; picture?: string };
      subscription: { status: string; plan?: string };
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
    });

    await this.setToken(response.access_token);
    await this.saveUserData(response.user, response.subscription);
    
    return response;
  }

  // AI endpoints
  async transcribe(audioFile: { uri: string; name: string; type: string }) {
    const formData = new FormData();
    formData.append('file', audioFile as any);

    const url = `${API_BASE_URL}/ai/transcribe`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Transcription failed' }));
      throw new Error(error.detail);
    }

    return response.json() as Promise<{ raw_text: string; input_language: string }>;
  }

  async autocorrect(rawText: string) {
    return this.request<{ canonical_text: string }>('/ai/autocorrect', {
      method: 'POST',
      body: JSON.stringify({ raw_text: rawText }),
    });
  }

  async classify(canonicalText: string) {
    return this.request<{
      intent: { value: string; confidence: number };
      context: { value: string; confidence: number };
      audience: { value: string; confidence: number };
      suggested_output: { value: string; confidence: number };
      tone: { preset: string; confidence: number };
      style: { length: string; emoji: string; confidence: number };
      input_language: { bcp47: string; confidence: number };
    }>('/ai/classify', {
      method: 'POST',
      body: JSON.stringify({ canonical_text: canonicalText }),
    });
  }

  async generate(canonicalText: string, selections: {
    intent: string;
    context: string;
    audience: string;
    output_type: string;
    tone_preset: string;
    length: string;
    emoji: string;
    input_language: string;
    output_language: string;
  }) {
    return this.request<{
      outputs: Array<{ id: number; title: string; text: string }>;
    }>('/ai/generate', {
      method: 'POST',
      body: JSON.stringify({
        canonical_text: canonicalText,
        selections,
      }),
    });
  }

  // Transformations
  async saveTransformation(data: {
    input_text: string;
    canonical_text: string;
    inferred_json: any;
    selected_json: any;
    outputs_json: any;
    input_language: string;
    output_language: string;
  }) {
    return this.request<{ id: string; created_at: string }>('/transformations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTransformations(cursor?: string, limit: number = 20) {
    const params = new URLSearchParams({ limit: limit.toString() });
    if (cursor) params.append('cursor', cursor);
    
    return this.request<{
      items: Array<{
        id: string;
        input_text: string;
        canonical_text: string;
        inferred_json: any;
        selected_json: any;
        outputs_json: any;
        input_language: string;
        output_language: string;
        created_at: string;
      }>;
      next_cursor?: string;
    }>(`/transformations?${params.toString()}`);
  }

  async deleteTransformation(id: string) {
    return this.request<{ ok: boolean }>(`/transformations/${id}`, {
      method: 'DELETE',
    });
  }

  // Stripe
  async createCheckoutSession(plan: 'monthly' | 'yearly') {
    return this.request<{ checkout_url: string }>('/stripe/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  }

  async getBillingPortal() {
    return this.request<{ portal_url: string }>('/billing/portal');
  }
}

export const api = new ApiService();

