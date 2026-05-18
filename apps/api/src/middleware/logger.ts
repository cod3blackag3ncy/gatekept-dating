import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma';

export async function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  
  res.on('finish', async () => {
    const duration = Date.now() - start;
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    }
    
    // Audit log for sensitive operations
    const sensitivePaths = ['/auth', '/matches', '/messages', '/reports'];
    const shouldLog = sensitivePaths.some(path => req.path.startsWith(path));
    
    if (shouldLog) {
      try {
        await prisma.auditLog.create({
          data: {
            userId: (req as any).user?.id,
            action: req.method,
            resource: req.path,
            metadata: JSON.stringify({
              body: req.body ? Object.keys(req.body) : undefined,
              query: req.query,
              statusCode: res.statusCode,
              duration,
            }),
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
          },
        });
      } catch (e) {
        // Don't fail the request if audit logging fails
        console.error('Audit log failed:', e);
      }
    }
  });
  
  next();
}
