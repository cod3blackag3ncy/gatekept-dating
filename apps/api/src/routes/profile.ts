import { Router } from 'express';
import { prisma } from '../services/prisma';
import { requireAuth, requireVerified, requireSubscription } from '../middleware/auth';
import type { FeedProfile, ApiResponse } from '@gatekept/shared';

const router = Router();

// Get current user profile
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: { user: req.user }
    });
  } catch (error) {
    next(error);
  }
});

// Update profile
router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const { displayName, bio, age, location, photos, videoUrl, interests } = req.body;
    
    const updated = await prisma.profile.update({
      where: { userId: req.user!.id },
      data: {
        ...(displayName && { displayName }),
        ...(bio !== undefined && { bio }),
        ...(age && { age }),
        ...(location !== undefined && { location }),
        ...(photos && { photos: JSON.stringify(photos) }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(interests && { interests: JSON.stringify(interests) }),
      }
    });
    
    res.json({
      success: true,
      data: { profile: updated }
    });
  } catch (error) {
    next(error);
  }
});

// Get feed (profiles to swipe)
router.get('/feed', requireAuth, requireVerified, requireSubscription, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    
    const userId = req.user!.id;
    
    // Get profiles excluding:
    // - Current user
    // - Already matched/swiped users
    // - Inactive profiles
    const swipedUserIds = await prisma.match.findMany({
      where: { userId },
      select: { targetId: true }
    });
    
    const excludedIds = [userId, ...swipedUserIds.map(m => m.targetId)];
    
    const profiles = await prisma.profile.findMany({
      where: {
        isActive: true,
        userId: { notIn: excludedIds },
        user: {
          verification: { status: 'verified' }
        }
      },
      take: limit,
      skip,
      orderBy: { createdAt: 'desc' }
    });
    
    // Transform to feed format
    const feed: FeedProfile[] = profiles.map(p => ({
      id: p.userId,
      displayName: p.displayName,
      age: p.age,
      bio: p.bio,
      location: p.location,
      photos: JSON.parse(p.photos),
      videoUrl: p.videoUrl || undefined,
      interests: JSON.parse(p.interests),
      distance: Math.floor(Math.random() * 20) + 1, // Mock distance
    }));
    
    res.json({
      success: true,
      data: {
        profiles: feed,
        pagination: {
          page,
          limit,
          hasMore: profiles.length === limit
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Upload profile photo (simplified - in production use S3/R2)
router.post('/upload-photo', requireAuth, async (req, res, next) => {
  try {
    const { imageUrl } = req.body;
    
    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        error: 'Image URL required'
      });
    }
    
    const profile = await prisma.profile.findUnique({
      where: { userId: req.user!.id }
    });
    
    const photos = JSON.parse(profile?.photos || '[]');
    photos.push(imageUrl);
    
    await prisma.profile.update({
      where: { userId: req.user!.id },
      data: { photos: JSON.stringify(photos) }
    });
    
    res.json({
      success: true,
      data: { photos }
    });
  } catch (error) {
    next(error);
  }
});

// Upload profile video
router.post('/upload-video', requireAuth, async (req, res, next) => {
  try {
    const { videoUrl } = req.body;
    
    if (!videoUrl) {
      return res.status(400).json({
        success: false,
        error: 'Video URL required'
      });
    }
    
    await prisma.profile.update({
      where: { userId: req.user!.id },
      data: { videoUrl }
    });
    
    res.json({
      success: true,
      data: { videoUrl }
    });
  } catch (error) {
    next(error);
  }
});

export { router as profileRouter };