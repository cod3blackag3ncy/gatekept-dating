import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';
import type { User } from '@gatekept/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const REFRESH_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '30d';

export interface TokenPayload {
  userId: string;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateTokens(payload: TokenPayload) {
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const refreshToken = jwt.sign({ userId: payload.userId }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES_IN });
  
  return {
    accessToken,
    refreshToken,
    expiresIn: 7 * 24 * 60 * 60, // 7 days in seconds
  };
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

export async function getUserById(id: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      verification: true,
      subscription: true,
    },
  });
  
  return user as User | null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      profile: true,
      verification: true,
      subscription: true,
    },
  });
  
  return user as User | null;
}

// Demo user for mock mode
export const DEMO_USER: User = {
  id: 'demo-user-123',
  email: 'demo@gatekept.app',
  passwordHash: '',
  createdAt: new Date(),
  updatedAt: new Date(),
  profile: {
    id: 'demo-profile-123',
    userId: 'demo-user-123',
    displayName: 'Demo User',
    bio: 'This is a demo account for testing',
    age: 28,
    gender: 'nonbinary',
    location: 'San Francisco, CA',
    photos: ['https://i.pravatar.cc/300?img=1'],
    videoUrl: undefined,
    interests: ['hiking', 'photography', 'coffee'],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  verification: {
    id: 'demo-verification-123',
    userId: 'demo-user-123',
    status: 'verified',
    provider: 'mock',
    providerId: 'mock-verification-123',
    verifiedAt: new Date(),
    createdAt: new Date(),
  },
  subscription: {
    id: 'demo-subscription-123',
    userId: 'demo-user-123',
    status: 'active',
    plan: 'premium',
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};
