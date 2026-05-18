'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Check, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'

export default function OnboardingPage() {
  const [step, setStep] = useState(1)
  const [bio, setBio] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [newInterest, setNewInterest] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  
  const router = useRouter()
  const { toast } = useToast()

  // Start camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user' },
          audio: false 
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch (error) {
        console.error('Camera access denied:', error)
        toast({
          title: 'Camera access required',
          description: 'Please allow camera access to continue',
          variant: 'destructive',
        })
      }
    }

    if (step === 3) {
      startCamera()
    }

    return () => {
      streamRef.current?.getTracks().forEach(track => track.stop())
    }
  }, [step])

  const startRecording = () => {
    if (!streamRef.current) return
    
    const mediaRecorder = new MediaRecorder(streamRef.current)
    const chunks: BlobPart[] = []
    
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data)
      }
    }
    
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      setVideoBlob(blob)
    }
    
    mediaRecorder.start()
    mediaRecorderRef.current = mediaRecorder
    setIsRecording(true)
    
    // Auto stop after 10 seconds
    setTimeout(() => {
      if (mediaRecorder.state === 'recording') {
        stopRecording()
      }
    }, 10000)
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
  }

  const addInterest = () => {
    if (newInterest.trim() && !interests.includes(newInterest.trim())) {
      setInterests([...interests, newInterest.trim()])
      setNewInterest('')
    }
  }

  const removeInterest = (interest: string) => {
    setInterests(interests.filter(i => i !== interest))
  }

  const handleComplete = async () => {
    setIsLoading(true)
    
    try {
      // Update profile
      await api.patch('/profile/me', {
        bio,
        interests,
      })
      
      // Upload video if recorded
      if (videoBlob) {
        const videoUrl = URL.createObjectURL(videoBlob)
        // In production, upload to S3/R2
        await api.post('/profile/upload-video', { videoUrl })
      }
      
      toast({
        title: 'Profile complete!',
        description: 'You\'re ready to start matching.',
      })
      
      router.push('/feed')
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save profile',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const totalSteps = 4
  const progress = (step / totalSteps) * 100

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Progress value={progress} className="h-2" />
          </div>
          <span className="text-sm text-gray-400">{step}/{totalSteps}</span>
        </div>
      </div>

      <div className="pt-20 px-4 pb-8 max-w-md mx-auto">
        {/* Step 1: Bio */}
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Tell us about yourself</h2>
            <p className="text-gray-400">Write a short bio that shows your personality.</p>
            
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="I love hiking, coffee, and..."
              className="w-full h-32 p-4 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-gray-500 resize-none"
              maxLength={500}
            />
            
            <div className="text-right text-sm text-gray-400">
              {bio.length}/500
            </div>
            
            <Button 
              onClick={() => setStep(2)}
              disabled={bio.length < 20}
              className="w-full bg-rose-500 hover:bg-rose-600"
            >
              Continue <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 2: Interests */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">What are you into?</h2>
            
            <p className="text-gray-400">Add interests to help with matching.</p>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addInterest()}
                placeholder="e.g., hiking"
                className="flex-1 h-10 px-3 rounded-lg bg-white/5 border border-white/10 text-white"
              />
              <Button onClick={addInterest} variant="outline">Add</Button>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {interests.map((interest) => (
                <button
                  key={interest}
                  onClick={() => removeInterest(interest)}
                  className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-sm hover:bg-rose-500/30"
                >
                  {interest} ×
                </button>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setStep(1)}
                className="flex-1"
              >
                Back
              </Button>
              <Button 
                onClick={() => setStep(3)}
                disabled={interests.length === 0}
                className="flex-1 bg-rose-500 hover:bg-rose-600"
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Video */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Record a video intro</h2>
            
            <p className="text-gray-400">This is what others will see first. Keep it short (10s max).</p>
            
            <div className="relative aspect-[9/16] bg-gray-900 rounded-xl overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
              />
              
              {videoBlob && (
                <video
                  src={URL.createObjectURL(videoBlob)}
                  className="absolute inset-0 w-full h-full object-cover"
                  autoPlay
                  loop
                  playsInline
                />
              )}
              
              {isRecording && (
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-mono">REC</span>
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setStep(2)}
                className="flex-1"
              >
                Back
              </Button>
              
              {!videoBlob ? (
                <Button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`flex-1 ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-rose-500 hover:bg-rose-600'}`}
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {isRecording ? 'Stop' : 'Record'}
                </Button>
              ) : (
                <Button
                  onClick={() => setStep(4)}
                  className="flex-1 bg-green-500 hover:bg-green-600"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Looks Good
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Verify */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Verify your identity</h2>
            
            <p className="text-gray-400">Gatekept is a verified community. Complete identity verification to start matching.</p>
            
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-500/20 flex items-center justify-center">
                <span className="text-2xl">🔒</span>
              </div>
              <h3 className="font-semibold mb-2">Why verify?</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>✓ Prove you\'re real</li>
                <li>✓ Get more matches</li>
                <li>✓ Access premium features</li>
              </ul>
            </div>
            
            <Button
              onClick={handleComplete}
              disabled={isLoading}
              className="w-full bg-rose-500 hover:bg-rose-600"
            >
              {isLoading ? 'Saving...' : 'Complete Setup'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}