'use client'

import { useState } from 'react'
import { Shield, CheckCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/toast'

interface VerificationGateProps {
  onComplete: () => void
}

export function VerificationGate({ onComplete }: VerificationGateProps) {
  const [isVerifying, setIsVerifying] = useState(false)
  const { toast } = useToast()

  const startVerification = async () => {
    setIsVerifying(true)
    
    // Simulate identity verification
    setTimeout(async () => {
      try {
        // Trigger webhook simulation
        await api.post('/auth/verify-webhook', {
          userId: 'current-user',
          status: 'success',
          providerId: 'mock-verification-123'
        })
        
        toast({
          title: 'Verified!',
          description: 'Your identity has been confirmed.',
        })
        
        onComplete()
      } catch (error) {
        toast({
          title: 'Verification failed',
          description: 'Please try again later.',
          variant: 'destructive',
        })
      } finally {
        setIsVerifying(false)
      }
    }, 2000)
  }

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
      <div className="max-w-sm w-full text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-blue-500/20 flex items-center justify-center">
          <Shield className="w-10 h-10 text-blue-500" />
        </div>
        
        <h1 className="text-2xl font-bold">Verify Your Identity</h1>
        
        <p className="text-gray-400">
          Gatekept is a verified community. We require identity verification to ensure
          everyone is who they say they are.
        </p>
        
        <div className="space-y-4 text-left bg-white/5 p-4 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span>Quick photo ID check</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span>Matches verified users</span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span>Unlock premium features</span>
          </div>
        </div>
        
        <Button
          onClick={startVerification}
          disabled={isVerifying}
          className="w-full bg-blue-500 hover:bg-blue-600"
        >
          {isVerifying ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            'Start Verification'
          )}
        </Button>
        
        <p className="text-xs text-gray-500">
          Your data is encrypted and never shared.
        </p>
      </div>
    </div>
  )
}