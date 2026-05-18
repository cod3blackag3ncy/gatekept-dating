import { prisma } from './prisma';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // Run every hour

export async function cleanupExpiredMessages(): Promise<number> {
  const now = new Date();
  
  const result = await prisma.message.deleteMany({
    where: {
      expiresAt: {
        lt: now
      }
    }
  });
  
  if (result.count > 0) {
    console.log(`🧹 Cleaned up ${result.count} expired messages`);
  }
  
  return result.count;
}

export function startMessageCleanupJob(): void {
  // Run immediately on startup
  cleanupExpiredMessages().catch(console.error);
  
  // Schedule recurring cleanup
  setInterval(() => {
    cleanupExpiredMessages().catch(console.error);
  }, CLEANUP_INTERVAL_MS);
  
  console.log('🕐 Message cleanup job started');
}
