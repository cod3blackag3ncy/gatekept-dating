import { Router } from 'express';
import { prisma } from '../services/prisma';
import { requireAuth, requireVerified, requireSubscription } from '../middleware/auth';
import type { SendMessageRequest, ApiResponse } from '@gatekept/shared';
import { getExpirationCountdown } from '@gatekept/shared';

const router = Router();

// MESSAGES_EXPIRE_AFTER = 72 hours
const MESSAGE_TTL_MS = 72 * 60 * 60 * 1000;

// Get messages for a match
router.get('/:matchId', requireAuth, requireVerified, requireSubscription, async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const userId = req.user!.id;
    
    // Verify user is part of this match
    const match = await prisma.match.findFirst({
      where: {
        id: matchId,
        isMutual: true,
        OR: [
          { userId },
          { targetId: userId }
        ]
      }
    });
    
    if (!match) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view these messages'
      });
    }
    
    const messages = await prisma.message.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' }
    });
    
    // Mark messages as viewed
    await prisma.message.updateMany({
      where: {
        matchId,
        senderId: { not: userId },
        isViewed: false
      },
      data: {
        isViewed: true,
        viewedAt: new Date()
      }
    });
    
    // Add expiration info
    const messagesWithExpiration = messages.map(msg => {
      const countdown = getExpirationCountdown(msg.expiresAt);
      return {
        ...msg,
        expiresIn: countdown.text,
        isExpired: countdown.expired
      };
    });
    
    res.json({
      success: true,
      data: { messages: messagesWithExpiration }
    });
  } catch (error) {
    next(error);
  }
});

// Send video message
router.post('/', requireAuth, requireVerified, requireSubscription, async (req, res, next) => {
  try {
    const { matchId, videoUrl, duration }: SendMessageRequest = req.body;
    const userId = req.user!.id;
    
    if (!matchId || !videoUrl || !duration) {
      return res.status(400).json({
        success: false,
        error: 'matchId, videoUrl, and duration required'
      });
    }
    
    // Verify match exists and is mutual
    const match = await prisma.match.findFirst({
      where: {
        id: matchId,
        isMutual: true,
        OR: [
          { userId },
          { targetId: userId }
        ]
      }
    });
    
    if (!match) {
      return res.status(403).json({
        success: false,
        error: 'Match not found or not mutual'
      });
    }
    
    const expiresAt = new Date(Date.now() + MESSAGE_TTL_MS);
    
    const message = await prisma.message.create({
      data: {
        matchId,
        senderId: userId,
        videoUrl,
        duration,
        expiresAt,
      }
    });
    
    res.json({
      success: true,
      data: { message }
    });
  } catch (error) {
    next(error);
  }
});

// Delete message (only sender can delete)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    
    const message = await prisma.message.findFirst({
      where: {
        id,
        senderId: userId
      }
    });
    
    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found or not authorized'
      });
    }
    
    await prisma.message.delete({
      where: { id }
    });
    
    res.json({
      success: true,
      message: 'Message deleted'
    });
  } catch (error) {
    next(error);
  }
});

export { router as messageRouter };