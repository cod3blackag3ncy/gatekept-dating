'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { X, Heart, MessageCircle, User, Crown, Shield } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import type { FeedProfile } from '@gatekept/shared'
import { PaywallModal } from '@/components/PaywallModal'
import { VerificationGate } from '@/components/VerificationGate'
import { ReportModal } from '@/components/ReportModal'

export default function FeedPage() {
  const [profiles, setProfiles] = useState<FeedProfile[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [showPaywall, setShowPaywall] = useState(false)
  const [showVerify, setShowVerify] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  
  const { user, isAuthenticated } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading])

  // Check gating on mount
  useEffect(() => {
    if (!user) return
    
    // Check verification
    if (user.verification?.status !== 'verified') {
      setShowVerify(true)
      return
    }
    
    // Check subscription
    const subscription = user.subscription
    const isActive = subscription && 
      (subscription.status === 'active' || subscription.status === 'trial') &&
      (!subscription.expiresAt || new Date(subscription.expiresAt) > new Date())
    
    if (!isActive) {
      setShowPaywall(true)
      return
    }
    
    // Load feed
    loadFeed()
  }, [user])

  const loadFeed = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/profile/feed')
      setProfiles(response.data.data.profiles)
    } catch (error: any) {
      const code = error.response?.data?.code
      if (code === 'VERIFICATION_REQUIRED') {
        setShowVerify(true)
      } else if (code === 'SUBSCRIPTION_REQUIRED') {
        setShowPaywall(true)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to load profiles',
          variant: 'destructive',
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwipe = async (action: 'pass' | 'connect') => {
    if (currentIndex >= profiles.length) return
    
    const profile = profiles[currentIndex]
    
    // Animate
    setSwipeDirection(action === 'connect' ? 'right' : 'left')
    
    setTimeout(async () => {
      try {
        await api.post('/matches', {
          targetId: profile.id,
          action,
        })
        
        if (action === 'connect') {
          toast({
            title: 'Connected!',
            description: `You liked ${profile.displayName}`,
          })
        }
      } catch (error) {
        console.error('Match error:', error)
      }
      
      setSwipeDirection(null)
      setCurrentIndex(prev => prev + 1)
    }, 300)
  }

  const currentProfile = profiles[currentIndex]

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (showVerify) {
    return <VerificationGate onComplete={() => { setShowVerify(false); loadFeed() }} />
  }

  if (showPaywall) {
    return <PaywallModal isOpen={true} onClose={() => {}} />
  }

  if (currentIndex >= profiles.length) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-white/10 flex items-center justify-center">
            <Heart className="w-10 h-10 text-rose-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">No more profiles</h2>
          <p className="text-gray-400">Check back later for more matches</p>
          <Button onClick={loadFeed} variant="outline" className="mt-4">
            Refresh
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/80 to-transparent p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Gatekept</h1>
          <div className="flex gap-4">
            <button 
              onClick={() => router.push('/matches')}
              className="relative p-2"
            >
              <MessageCircle className="w-6 h-6" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-rose-500 rounded-full" />
            </button>
            <button 
              onClick={() => router.push('/profile')}
              className="p-2"
            >
              <User className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Profile Card */}
      <div className="relative h-screen flex flex-col">
        <div 
          className={`flex-1 relative transition-transform duration-300 ${
            swipeDirection === 'left' ? '-translate-x-full opacity-0' : 
            swipeDirection === 'right' ? 'translate-x-full opacity-0' : ''
          }`}
        >
          {currentProfile ? (
            <>
              {/* Video/Image Background */}
              <div className="absolute inset-0 bg-gray-900">
                {currentProfile.videoUrl ? (
                  <video
                    src={currentProfile.videoUrl}
                    className="w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                  />
                ) : (
                  <img
                    src={currentProfile.photos[0] || 'https://via.placeholder.com/400x600'}
                    alt={currentProfile.displayName}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
              </div>

              {/* Info */}
              <div className="absolute bottom-32 left-0 right-0 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <h2 className="text-3xl font-bold">
                    {currentProfile.displayName}, {currentProfile.age}
                  </h2>
                  <Shield className="w-5 h-5 text-blue-400" />
                </div>
                
                <p className="text-gray-300 mb-2">{currentProfile.bio}</p>
                
                <div className="flex flex-wrap gap-2">
                  {currentProfile.interests.slice(0, 5).map((interest) => (
                    <span 
                      key={interest}
                      className="px-2 py-1 rounded-full bg-white/20 text-sm"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              {/* Report button */}
              <button
                onClick={() => setShowReport(true)}
                className="absolute top-20 right-4 p-2 rounded-full bg-black/50"
              >
                <span className="text-xs">⚠️ Report</span>
              </button>
            </>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="fixed bottom-8 left-0 right-0 flex justify-center gap-6 p-4">
          <button
            onClick={() => handleSwipe('pass')}
            className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <X className="w-8 h-8 text-gray-400" />
          </button>
          
          <button
            onClick={() => handleSwipe('connect')}
            className="w-16 h-16 rounded-full bg-rose-500 flex items-center justify-center hover:bg-rose-600 transition-colors"
          >
            <Heart className="w-8 h-8 text-white" />
          </button>
        </div>
      </div>

      {showReport && currentProfile && (
        <ReportModal
          userId={currentProfile.id}
          userName={currentProfile.displayName}
          isOpen={showReport}
          onClose={() => setShowReport(false)}
        />
      )}
    </div>
  )
}

import { Button } from '@/components/ui/button'