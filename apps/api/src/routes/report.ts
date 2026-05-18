import { Router } from 'express';
import { prisma } from '../services/prisma';
import { requireAuth } from '../middleware/auth';
import type { CreateReportRequest, ApiResponse } from '@gatekept/shared';

const router = Router();

// Create report
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { reportedId, reason, details }: CreateReportRequest = req.body;
    const reporterId = req.user!.id;
    
    if (!reportedId || !reason) {
      return res.status(400).json({
        success: false,
        error: 'reportedId and reason required'
      });
    }
    
    if (reportedId === reporterId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot report yourself'
      });
    }
    
    // Check if user exists
    const reported = await prisma.user.findUnique({
      where: { id: reportedId }
    });
    
    if (!reported) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check for existing report
    const existing = await prisma.report.findFirst({
      where: {
        reporterId,
        reportedId
      }
    });
    
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Already reported this user'
      });
    }
    
    const report = await prisma.report.create({
      data: {
        reporterId,
        reportedId,
        reason,
        details,
        status: 'pending'
      }
    });
    
    res.status(201).json({
      success: true,
      data: { report },
      message: 'Report submitted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export { router as reportRouter };