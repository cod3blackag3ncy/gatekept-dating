# Environment Setup

## GitHub Repo
- **URL:** https://github.com/cod3blackag3ncy/gatekept-dating

## Demo Credentials (Mock Mode)
When running with `MOCK_AUTH=true`, you can use:
- **Email:** demo@gatekept.app
- **Password:** (any password works)

## Environment Variables Template

### API (.env)
```env
# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="change-this-in-production"
JWT_EXPIRES_IN="7d"
REFRESH_TOKEN_EXPIRES_IN="30d"

# Server
PORT=3001
NODE_ENV="development"
API_URL="http://localhost:3001"

# Mock Mode (for testing without external services)
MOCK_AUTH=true
MOCK_IDENTITY=true
MOCK_SUBSCRIPTION=true
MOCK_STORAGE=true

# Verification Provider
STRIPE_WEBHOOK_SECRET=""

# Admin Access
ADMIN_SECRET_KEY="admin-secret-key"
```

### Web (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Quick Start

1. **Clone and install:**
```bash
git clone https://github.com/cod3blackag3ncy/gatekept-dating.git
cd gatekept-dating
npm install
```

2. **Setup environment:**
```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

3. **Run database migrations:**
```bash
cd apps/api
npx prisma migrate dev
```

4. **Start development:**
```bash
# Terminal 1 - API
cd apps/api && npm run dev

# Terminal 2 - Web
cd apps/web && npm run dev
```

## Mock/Demo Mode

Set these in your API .env to run without external services:
- `MOCK_AUTH=true` - Auto-login with demo user
- `MOCK_IDENTITY=true` - Auto-approve verification
- `MOCK_SUBSCRIPTION=true` - All features unlocked
- `MOCK_STORAGE=true` - In-memory storage

## Architecture

```
gatekept-dating/
├── apps/
│   ├── api/           # Express API + Prisma
│   └── web/           # Next.js PWA
├── packages/
│   └── shared/        # Types & utilities
├── turbo.json         # Monorepo config
└── README.md
```

## API Endpoints

### Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/verify-webhook`

### Profile
- `GET /profile/me`
- `PATCH /profile/me`
- `GET /profile/feed`

### Matches
- `POST /matches` (pass/connect)
- `GET /matches/mutual`

### Messages
- `GET /messages/:matchId`
- `POST /messages`
- `DELETE /messages/:id`

### Reports
- `POST /reports`

### Admin
- `GET /admin/reports` (requires X-Admin-Key header)
- `GET /admin/stats`

## Features

✅ Vertical video feed (TikTok-style)
✅ Camera capture for onboarding
✅ Pass/Connect swiping
✅ Mutual matches view
✅ Video-only messaging with 72hr expiration
✅ Real-time countdown timer
✅ Paywall modal
✅ Verification gate
✅ Report/flag UI
✅ PWA with offline support
✅ Mobile-first responsive design