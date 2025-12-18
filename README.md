# AudWiz - AI-Powered Voice & Text Transformation

A mobile-first MVP application that accepts voice/audio/text, transcribes, classifies intent/context/audience/tone with confidence, and generates **exactly 3** polished output variants. Supports multilingual input/output with subscription-gated access via Stripe.

## 🏗️ Architecture

```
audwiz/
├── backend/          # FastAPI Python backend
│   ├── app/
│   │   ├── api/      # API routes
│   │   ├── core/     # Config, security, middleware
│   │   ├── db/       # Database models
│   │   ├── schemas/  # Pydantic schemas
│   │   └── services/ # OpenAI & Stripe services
│   └── alembic/      # Database migrations
│
└── mobile/           # Expo React Native app
    └── src/
        ├── components/  # Reusable UI components
        ├── context/     # React Context providers
        ├── hooks/       # Custom hooks
        ├── screens/     # App screens
        ├── services/    # API client
        └── theme/       # UI theme configuration
```

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL (or use SQLite for local dev)
- OpenAI API key
- Google Cloud Console project (for OAuth)
- Stripe account (for subscriptions)

---

## Backend Setup

### 1. Navigate to backend directory

```bash
cd backend
```

### 2. Create virtual environment

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Copy `env.example.txt` to `.env` and fill in your values:

```bash
copy env.example.txt .env  # Windows
cp env.example.txt .env    # macOS/Linux
```

Edit `.env`:

```env
# Database (use SQLite for local dev)
DATABASE_URL=sqlite:///./audwiz.db
# For PostgreSQL:
# DATABASE_URL=postgresql://user:password@localhost:5432/audwiz

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key

# JWT (generate a secure random string)
JWT_SECRET_KEY=your-super-secret-jwt-key-change-in-production

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com

# Stripe
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
STRIPE_PRICE_MONTHLY=price_monthly_id
STRIPE_PRICE_YEARLY=price_yearly_id

# App URLs
FRONTEND_URL=http://localhost:8081
BACKEND_URL=http://localhost:8000
```

### 5. Run database migrations

```bash
# Initialize database tables (auto-created on first run)
# Or use Alembic for migrations:
alembic upgrade head
```

### 6. Start the backend server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

- API docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

---

## Mobile App Setup

### 1. Navigate to mobile directory

```bash
cd mobile
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `env.example.txt` to `.env`:

```bash
copy env.example.txt .env  # Windows
cp env.example.txt .env    # macOS/Linux
```

Edit `.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:8000
EXPO_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

**For Android Emulator:** Use `http://10.0.2.2:8000` as the API URL.

### 4. Start the Expo development server

```bash
npx expo start
```

### 5. Run on device/emulator

- Press `a` for Android emulator
- Press `i` for iOS simulator
- Press `w` for web browser
- Scan QR code with Expo Go app for physical device

---

## 🔧 Configuration Details

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable the Google+ API
4. Go to Credentials → Create Credentials → OAuth Client ID
5. Configure consent screen
6. Create OAuth 2.0 Client IDs for:
   - Web application
   - Android
   - iOS
7. Add redirect URIs for Expo:
   - `https://auth.expo.io/@your-username/audwiz`
   - `exp://localhost:8081`

### Stripe Setup

1. Create account at [Stripe Dashboard](https://dashboard.stripe.com)
2. Get API keys from Developers → API keys
3. Create Products:
   - Monthly plan: $12/month
   - Yearly plan: $60/year
4. Get the Price IDs for each product
5. Set up webhook endpoint:
   - URL: `https://your-domain.com/stripe/webhook`
   - Events to listen for:
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_failed`

### For local webhook testing, use Stripe CLI:

```bash
stripe listen --forward-to localhost:8000/stripe/webhook
```

---

## 📱 Features

### Create Screen
- **Speak**: Record voice directly
- **Upload**: Select audio files
- **Paste**: Enter text manually
- Auto-transcription using OpenAI
- Auto-classification with confidence scores
- Manual override for all settings
- Generate 3 distinct output variants
- Copy and save to history

### History Screen
- View all saved transformations
- Tap to see full details
- Copy any output
- Soft delete

### Account Screen
- Google profile display
- Subscription status
- Upgrade to premium plans
- Manage subscription via Stripe portal
- Sign out

---

## 🔌 API Endpoints

### Authentication
- `POST /auth/google` - Sign in with Google ID token

### AI Processing
- `POST /ai/transcribe` - Transcribe audio file
- `POST /ai/autocorrect` - Fix spelling/grammar
- `POST /ai/classify` - Classify text intent/context
- `POST /ai/generate` - Generate 3 output variants

### Transformations
- `POST /transformations` - Save transformation
- `GET /transformations` - List with cursor pagination
- `DELETE /transformations/{id}` - Soft delete

### Stripe
- `POST /stripe/create-checkout-session` - Start subscription
- `POST /stripe/webhook` - Handle Stripe events
- `GET /billing/portal` - Get billing portal URL

---

## 🎨 UI Theme

The app uses a calm futuristic dark theme:

- **Primary**: Cyan (`#00d4ff`)
- **Secondary**: Purple (`#bb86fc`)
- **Background**: Deep space blue (`#0a0a1a`)
- **Surface**: Dark blue (`#121225`)

---

## 📊 Database Schema

### Users
- `id`, `email`, `name`, `picture`, `auth_provider`, `created_at`, `updated_at`

### Subscriptions
- `user_id`, `stripe_customer_id`, `stripe_subscription_id`, `plan`, `status`, `current_period_end`

### Transformations
- `id`, `user_id`, `input_text`, `canonical_text`, `inferred_json`, `selected_json`, `outputs_json`, `input_language`, `output_language`, `input_hash`, `created_at`, `deleted_at`

---

## 🚢 Production Deployment

### Backend (Docker)

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Mobile (EAS Build)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for production
eas build --platform all --profile production
```

---

## 🔒 Security

- OpenAI API key stored only on backend
- JWT tokens for session management
- Rate limiting (100 requests/minute per user)
- Request logging with IDs
- Stripe webhook signature verification
- HTTPS required in production

---

## 📝 License

MIT License - See LICENSE file for details.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## 📧 Support

For support, email support@audwiz.app

