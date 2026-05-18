// User Types
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  profile?: Profile;
  verification?: Verification;
  subscription?: Subscription;
}

export interface Profile {
  id: string;
  userId: string;
  displayName: string;
  bio: string;
  age: number;
  gender: 'male' | 'female' | 'nonbinary' | 'other';
  location: string;
  photos: string[];
  videoUrl?: string;
  interests: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Verification {
  id: string;
  userId: string;
  status: 'pending' | 'verified' | 'failed';
  provider: string;
  providerId?: string;
  verifiedAt?: Date;
  createdAt: Date;
}

export interface Subscription {
  id: string;
  userId: string;
  status: 'trial' | 'active' | 'expired' | 'cancelled';
  plan: 'free' | 'basic' | 'premium';
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Match {
  id: string;
  userId: string;
  targetId: string;
  action: 'pass' | 'connect';
  isMutual: boolean;
  createdAt: Date;
}

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  videoUrl: string;
  duration: number;
  expiresAt: Date;
  isViewed: boolean;
  viewedAt?: Date;
  createdAt: Date;
}

export interface Report {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  details?: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'actioned';
  createdAt: Date;
  updatedAt: Date;
}

// API Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  age: number;
  gender: Profile['gender'];
}

export interface MatchRequest {
  targetId: string;
  action: 'pass' | 'connect';
}

export interface SendMessageRequest {
  matchId: string;
  videoUrl: string;
  duration: number;
}

export interface CreateReportRequest {
  reportedId: string;
  reason: string;
  details?: string;
}

// Feed Types
export interface FeedProfile {
  id: string;
  displayName: string;
  age: number;
  bio: string;
  location: string;
  photos: string[];
  videoUrl?: string;
  interests: string[];
  distance?: number;
}

export interface MutualMatch {
  matchId: string;
  user: {
    id: string;
    displayName: string;
    photo: string;
  };
  matchedAt: Date;
  hasNewMessage: boolean;
}