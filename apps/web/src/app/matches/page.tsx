'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Clock, AlertCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import type { MutualMatch, Message } from '@gatekept/shared'
import { getExpirationCountdown, formatDuration } from '@gatekept/shared'

export function MatchesPage() {
  const [matches, setMatches] = useState<MutualMatch[]>([])
  const [selectedMatch, setSelectedMatch] = useState<MutualMatch | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    loadMatches()
  }, [])

  useEffect(() => {
    if (selectedMatch) {
      loadMessages(selectedMatch.matchId)
    }
  }, [selectedMatch])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const loadMatches = async () => {
    try {
      const response = await api.get('/matches/mutual')
      setMatches(response.data.data.matches)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load matches',
        variant: 'destructive',
      })
    }
  }

  const loadMessages = async (matchId: string) => {
    try {
      const response = await api.get(`/messages/${matchId}`)
      setMessages(response.data.data.messages)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load messages',
        variant: 'destructive',
      })
    }
  }

  const sendMessage = async () => {
    if (!selectedMatch || !videoBlob) return

    try {
      // In production, upload to S3/R2 first
      const videoUrl = URL.createObjectURL(videoBlob)
      
      await api.post('/messages', {
        matchId: selectedMatch.matchId,
        videoUrl,
        duration: 10, // 10 seconds
      })
      
      setVideoBlob(null)
      loadMessages(selectedMatch.matchId)
      
      toast({
        title: 'Sent!',
        description: 'Your video message was sent',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send message',
        variant: 'destructive',
      })
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' },
        audio: true 
      })
      
      const mediaRecorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
        }
      }
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' })
        setVideoBlob(blob)
        stream.getTracks().forEach(track => track.stop())
      }
      
      mediaRecorder.start()
      setIsRecording(true)
      
      // Auto stop after 10 seconds
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop()
          setIsRecording(false)
        }
      }, 10000)
    } catch (error) {
      toast({
        title: 'Camera access denied',
        description: 'Please allow camera access to send video messages',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md p-4 border-b border-white/10">
        <h1 className="text-xl font-bold">Matches</h1>
      </header>

      <div className="pt-16">
        {matches.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-400">No matches yet. Keep swiping!</p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {matches.map((match) => (
              <button
                key={match.matchId}
                onClick={() => setSelectedMatch(match)}
                className="w-full p-4 flex items-center gap-4 hover:bg-white/5 transition-colors"
              >
                <img
                  src={match.user.photo}
                  alt={match.user.displayName}
                  className="w-14 h-14 rounded-full object-cover"
                />
                <div className="flex-1 text-left">
                  <h3 className="font-semibold">{match.user.displayName}</h3>
                  <p className="text-sm text-gray-400">Matched recently</p>
                </div>
                {match.hasNewMessage && (
                  <div className="w-2 h-2 bg-rose-500 rounded-full" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Chat Dialog */}
      <Dialog open={!!selectedMatch} onOpenChange={() => setSelectedMatch(null)}>
        <DialogContent className="max-w-md h-[80vh] bg-gray-900 border-white/10">
          {selectedMatch && (
            <>
              <DialogHeader className="border-b border-white/10 pb-4">
                <DialogTitle className="flex items-center gap-3">
                  <img
                    src={selectedMatch.user.photo}
                    alt={selectedMatch.user.displayName}
                    className="w-10 h-10 rounded-full"
                  />
                  <span>{selectedMatch.user.displayName}</span>
                </DialogTitle>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="text-center text-sm text-gray-400 py-4">
                  🎉 It&apos;s a match! Say hello with a video message.
                </div>

                {messages.map((msg) => {
                  const countdown = getExpirationCountdown(msg.expiresAt)
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.senderId === selectedMatch.user.id ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className="max-w-[80%] space-y-1">
                        <div className="relative rounded-lg overflow-hidden bg-white/10">
                          <video
                            src={msg.videoUrl}
                            className="w-48 h-64 object-cover"
                            controls
                          />
                          
                          {!countdown.expired && (
                            <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-full bg-black/70 text-xs">
                              <Clock className="w-3 h-3" />
                              {countdown.text}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between text-xs text-gray-400">
                          <span>{formatDuration(msg.duration)}</span>
                          <span>{msg.isViewed ? '✓ Viewed' : '✓ Sent'}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Recording Area */}
              <div className="border-t border-white/10 pt-4">
                {isRecording ? (
                  <div className="flex items-center justify-center gap-2 py-4">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                    <span>Recording... (max 10s)</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsRecording(false)}
                    >
                      Stop
                    </Button>
                  </div>
                ) : videoBlob ? (
                  <div className="space-y-2">
                    <video
                      src={URL.createObjectURL(videoBlob)}
                      className="w-full h-40 object-cover rounded-lg"
                      autoPlay
                      loop
                      muted
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setVideoBlob(null)}
                      >
                        Retake
                      </Button>
                      <Button
                        className="flex-1 bg-rose-500 hover:bg-rose-600"
                        onClick={sendMessage}
                      >
                        Send
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    className="w-full bg-rose-500 hover:bg-rose-600"
                    onClick={startRecording}
                  >
                    📹 Record Video Message
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}