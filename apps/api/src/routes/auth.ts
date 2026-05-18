import { Router } from 'express';
import { prisma } from '../services/prisma';
import { hashPassword, verifyPassword, generateTokens, DEMO_USER } from '../services/auth';
import { requireAuth } from '../middleware/auth';
import type { RegisterRequest, LoginRequest, ApiResponse, AuthTokens } from '@gatekept/shared';

const router = Router();

// Register
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, displayName, age, gender }: RegisterRequest = req.body;
    
    // Validation
    if (!email || !password || !displayName || !age || !gender) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }
    
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters'
      });
    }
    
    if (age < 18) {
      return res.status(400).json({
        success: false,
        error: 'Must be 18 or older'
      });
    }
    
    // Check if email exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'Email already registered'
      });
    }
    
    // Hash password
    const passwordHash = await hashPassword(password);
    
    // Create user with profile
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        profile: {
          create: {
            displayName,
            age,
            gender,
            photos: JSON.stringify([]),
            interests: JSON.stringify([]),
          }
        },
        verification: {
          create: {
            status: process.env.MOCK_IDENTITY === 'true' ? 'verified' : 'pending',
          }
        },
        subscription: {
          create: {
            status: 'trial',
            plan: 'basic',
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 day trial
          }
        }
      },
      include: {
        profile: true,
        verification: true,
        subscription: true,
      }
    });
    
    // Generate tokens
    const tokens = generateTokens({ userId: user.id, email: user.email });
    
    const response: ApiResponse<{ user: typeof user; tokens: AuthTokens }> = {
      success: true,
      data: {
        user: {
          ...user,
          passwordHash: undefined,
        } as any,
        tokens
      }
    };
    
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
    // Mock mode - auto login
    if (process.env.MOCK_AUTH === 'true') {
      const tokens = generateTokens({ userId: DEMO_USER.id, email: DEMO_USER.email });
      return res.json({
        success: true,
        data: {
          user: DEMO_USER,
          tokens
        }
      });
    }
    
    const { email, password }: LoginRequest = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password required'
      });
    }
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        profile: true,
        verification: true,
        subscription: true,
      }
    });
    
    if (!user || !await verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }
    
    // Generate tokens
    const tokens = generateTokens({ userId: user.id, email: user.email });
    
    const response: ApiResponse<{ user: typeof user; tokens: AuthTokens }> = {
      success: true,
      data: {
        user: {
          ...user,
          passwordHash: undefined,
        } as any,
        tokens
      }
    };
    
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get current user
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        user: {
          ...req.user,
          passwordHash: undefined,
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Identity verification webhook (simulates Stripe Identity)
router.post('/verify-webhook', async (req, res, next) => {
  try {
    const { userId, status, providerId } = req.body;
    
    // Verify webhook signature (simplified)
    // In production, verify Stripe signature header
    
    if (process.env.MOCK_IDENTITY === 'true') {
      return res.json({
        success: true,
        message: 'Mock verification accepted'
      });
    }
    
    // Update verification status
    await prisma.verification.update({
      where: { userId },
      data: {
        status: status === 'success' ? 'verified' : 'failed',
        providerId,
        verifiedAt: status === 'success' ? new Date() : undefined,
      }
    });
    
    res.json({
      success: true,
      message: 'Verification processed'
    });
  } catch (error) {
    next(error);
  }
});

export { router as authRouter };