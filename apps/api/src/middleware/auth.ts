import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, getUserById, DEMO_USER } from '../services/auth';
import type { User } from '@gatekept/shared';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  // Mock mode bypass
  if (process.env.MOCK_AUTH === 'true') {
    req.user = DEMO_USER;
    return next();
  }
  
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authorization header required'
      });
    }
    
    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);
    
    const user = await getUserById(payload.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User not found'
      });
    }
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
}

export async function requireVerified(req: Request, res: Response, next: NextFunction) {
  // Mock mode bypass
  if (process.env.MOCK_IDENTITY === 'true') {
    return next();
  }
  
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  
  if (req.user.verification?.status !== 'verified') {
    return res.status(403).json({
      success: false,
      error: 'Identity verification required',
      code: 'VERIFICATION_REQUIRED'
    });
  }
  
  next();
}

export async function requireSubscription(req: Request, res: Response, next: NextFunction) {
  // Mock mode bypass
  if (process.env.MOCK_SUBSCRIPTION === 'true') {
    return next();
  }
  
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  
  const subscription = req.user.subscription;
  const isActive = subscription && 
    (subscription.status === 'active' || subscription.status === 'trial') &&
    (!subscription.expiresAt || subscription.expiresAt > new Date());
  
  if (!isActive) {
    return res.status(403).json({
      success: false,
      error: 'Active subscription required',
      code: 'SUBSCRIPTION_REQUIRED'
    });
  }
  
  next();
}
