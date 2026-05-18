# Gatekept Video Dating

A premium video-first dating PWA with gated access, verification, and ephemeral messaging.

## Features

- **Vertical Video Feed** - Swipe through video profiles
- **Identity Verification** - Stripe Identity webhook integration
- **Paywall Gating** - Subscription-based access control
- **Ephemeral Messaging** - 72-hour video messages that auto-delete
- **Mutual Matching** - Connect only when both parties agree
- **Moderation Tools** - Report and review system

## Tech Stack

- **Frontend:** Next.js 14 + Tailwind CSS + shadcn/ui
- **Backend:** Node.js + Express + Prisma
- **Database:** SQLite (embedded)
- **Deployment:** Vercel

## Quick Start

### Prerequisites

- Node.js 20+
- npm 9+

### Installation

```bash
# Clone the repo
git clone https://github.com/wizelements/gatekept-dating.git
cd gatekept-dating

# Install dependencies
npm install

# Set up environment variables
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
```

### Demo Mode

For testing without external services, set these environment variables:

```env
MOCK_AUTH=true
MOCK_IDENTITY=true
MOCK_SUBSCRIPTION=true
MOCK_STORAGE=true
```

## Project Structure

```
gatekept-dating/
├── apps/
│   ├── web/          # Next.js PWA
│   └── api/          # Express API server
├── packages/
│   └── shared/       # Shared types and utilities
├── .github/
│   └── workflows/    # CI/CD pipelines
└── turbo.json        # Monorepo config
```

## Deployment

### Vercel

```bash
# Deploy web app
vercel --cwd apps/web

# Deploy API
vercel --cwd apps/api
```

### Environment Variables

See `.env.example` files in `apps/web` and `apps/api` for required variables.

## API Documentation

### Auth Endpoints

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/verify-webhook` - Identity verification webhook

### Profile Endpoints

- `GET /me` - Get current user
- `PATCH /profile` - Update profile
- `GET /feed` - Get profile feed

### Match Endpoints

- `POST /matches` - Pass or connect
- `GET /matches/mutual` - Get mutual matches

### Message Endpoints

- `GET /messages/:matchId` - Get messages
- `POST /messages` - Send video message
- `DELETE /messages/:id` - Delete message

## License

MIT