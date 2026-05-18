# Deployment Guide

## Vercel Deployment

### Prerequisites
- Vercel account
- GitHub account
- Vercel CLI installed: `npm i -g vercel`

### Web App (Frontend)

1. **Navigate to web app:**
```bash
cd apps/web
```

2. **Deploy to Vercel:**
```bash
vercel --prod
```

3. **Set environment variables:**
```bash
vercel env add NEXT_PUBLIC_API_URL
# Enter your API URL (e.g., https://gatekept-api.vercel.app)
```

### API (Backend)

1. **Navigate to API:**
```bash
cd apps/api
```

2. **Deploy to Vercel:**
```bash
vercel --prod
```

3. **Set environment variables in Vercel dashboard:**
- `DATABASE_URL` - SQLite file path
- `JWT_SECRET` - Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- `NODE_ENV` = "production"
- `MOCK_AUTH` = "false" (or "true" for demo)
- `MOCK_IDENTITY` = "false"
- `MOCK_SUBSCRIPTION` = "false"
- `ADMIN_SECRET_KEY` - Admin access key

4. **Run database migrations:**
```bash
vercel --cwd apps/api env pull
cd apps/api
npx prisma migrate deploy
```

## Production Checklist

- [ ] Change JWT_SECRET to secure random string
- [ ] Set NODE_ENV to "production"
- [ ] Configure Stripe webhook for identity verification
- [ ] Set up external file storage (S3/R2) for videos
- [ ] Configure subscription provider (RevenueCat/Stripe)
- [ ] Enable rate limiting
- [ ] Add custom domain
- [ ] Configure HTTPS

## Demo Mode

To run without any external services:

1. Set these environment variables:
```env
MOCK_AUTH=true
MOCK_IDENTITY=true
MOCK_SUBSCRIPTION=true
MOCK_STORAGE=true
```

2. The app will auto-login with demo credentials

## Monitoring

After deployment, verify:
- [ ] Login/Register works
- [ ] Onboarding flow completes
- [ ] Feed loads profiles
- [ ] Swiping passes/connects
- [ ] Mutual matches appear
- [ ] Video messaging works
- [ ] 72hr expiration countdown
- [ ] Report flow works