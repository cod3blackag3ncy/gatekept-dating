import { Router } from 'express';
import { prisma } from '../services/prisma';
import { requireAuth, requireVerified, requireSubscription } from '../middleware/auth';
import type { MatchRequest, MutualMatch, ApiResponse } from '@gatekept/shared';

const router = Router();

// Pass or connect on a profile
router.post('/', requireAuth, requireVerified, requireSubscription, async (req, res, next) => {
  try {
    const { targetId, action }: MatchRequest = req.body;
    
    if (!targetId || !action) {
      return res.status(400).json({
        success: false,
        error: 'targetId and action required'
      });
    }
    
    if (!['pass', 'connect'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: 'action must be pass or connect'
      });
    }
    
    const userId = req.user!.id;
    
    // Check if match already exists
    const existing = await prisma.match.findUnique({
      where: {
        userId_targetId: { userId, targetId }
      }
    });
    
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Already swiped this profile'
      });
    }
    
    // Check for reverse match (mutual)
    const reverseMatch = await prisma.match.findFirst({
      where: {
        userId: targetId,
        targetId: userId,
        action: 'connect'
      }
    });
    
    const isMutual = action === 'connect' && reverseMatch?.action === 'connect';
    
    // Create match
    const match = await prisma.match.create({
      data: {
        userId,
        targetId,
        action,
        isMutual,
      }
    });
    
    // Update reverse match if mutual
    if (isMutual && reverseMatch) {
      await prisma.match.update({
        where: { id: reverseMatch.id },
        data: { isMutual: true }
      });
    }
    
    res.json({
      success: true,
      data: {
        match,
        isMutual,
        message: isMutual ? "It's a match!" : 'Action recorded'
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get mutual matches
router.get('/mutual', requireAuth, requireVerified, requireSubscription, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    
    const matches = await prisma.match.findMany({
      where: {
        userId,
        isMutual: true
      },
      include: {
        target: {
          include: {
            profile: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    // Check for new messages
    const mutualMatches: MutualMatch[] = await Promise.all(
      matches.map(async (match) => {
        const hasNewMessage = await prisma.message.findFirst({
          where: {
            matchId: match.id,
            senderId: { not: userId },
            isViewed: false
          }
        });
        
        return {
          matchId: match.id,
          user: {
            id: match.target.id,
            displayName: match.target.profile?.displayName || 'Unknown',
            photo: JSON.parse(match.target.profile?.photos || '[]')[0] || ''
          },
          matchedAt: match.createdAt,
          hasNewMessage: !!hasNewMessage
        };
      })
    );
    
    res.json({
      success: true,
      data: { matches: mutualMatches }
    });
  } catch (error) {
    next(error);
  }
});

// Get match by ID
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    
    const match = await prisma.match.findFirst({
      where: {
        id,
        OR: [
          { userId },
          { targetId: userId }
        ]
      },
      include: {
        user: { include: { profile: true } },
        target: { include: { profile: true } }
      }
    });
    
    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }
    
    res.json({
      success: true,
      data: { match }
    });
  } catch (error) {
    next(error);
  }
});

export { router as matchRouter };