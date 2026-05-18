import { Router } from 'express';
import { prisma } from '../services/prisma';
import type { ApiResponse } from '@gatekept/shared';

const router = Router();

// Admin middleware
function requireAdmin(req: any, res: any, next: any) {
  const adminKey = req.headers['x-admin-key'];
  
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
  }
  
  next();
}

// Get all reports
router.get('/reports', requireAdmin, async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    
    const where = status ? { status } : {};
    
    const [reports, total] = await Promise.all([
      prisma.report.findMany({
        where,
        include: {
          reporter: {
            include: { profile: true }
          },
          reported: {
            include: { profile: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.report.count({ where })
    ]);
    
    res.json({
      success: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Update report status
router.patch('/reports/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['pending', 'reviewed', 'dismissed', 'actioned'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }
    
    const report = await prisma.report.update({
      where: { id },
      data: { status }
    });
    
    // If actioned, deactivate reported user
    if (status === 'actioned') {
      await prisma.profile.update({
        where: { userId: report.reportedId },
        data: { isActive: false }
      });
    }
    
    res.json({
      success: true,
      data: { report }
    });
  } catch (error) {
    next(error);
  }
});

// Get audit logs
router.get('/audit-logs', requireAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;
    
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.auditLog.count()
    ]);
    
    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get stats
router.get('/stats', requireAdmin, async (req, res, next) => {
  try {
    const [
      totalUsers,
      verifiedUsers,
      activeSubscriptions,
      pendingReports,
      totalMatches,
      mutualMatches
    ] = await Promise.all([
      prisma.user.count(),
      prisma.verification.count({ where: { status: 'verified' } }),
      prisma.subscription.count({ 
        where: { 
          status: { in: ['active', 'trial'] }
        } 
      }),
      prisma.report.count({ where: { status: 'pending' } }),
      prisma.match.count(),
      prisma.match.count({ where: { isMutual: true } })
    ]);
    
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          verified: verifiedUsers,
          verificationRate: totalUsers > 0 ? (verifiedUsers / totalUsers * 100).toFixed(1) : 0
        },
        subscriptions: {
          active: activeSubscriptions
        },
        reports: {
          pending: pendingReports
        },
        matches: {
          total: totalMatches,
          mutual: mutualMatches,
          rate: totalMatches > 0 ? (mutualMatches / totalMatches * 100).toFixed(1) : 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export { router as adminRouter };