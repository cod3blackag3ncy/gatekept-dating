'use client'

import { useState } from 'react'
import { Flag, AlertTriangle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/toast'

interface ReportModalProps {
  userId: string
  userName: string
  isOpen: boolean
  onClose: () => void
}

const reportReasons = [
  'Inappropriate content',
  'Fake profile',
  'Harassment',
  'Spam',
  'Underage',
  'Other',
]

export function ReportModal({ userId, userName, isOpen, onClose }: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState('')
  const [details, setDetails] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (!selectedReason) return
    
    setIsSubmitting(true)
    
    try {
      await api.post('/reports', {
        reportedId: userId,
        reason: selectedReason,
        details,
      })
      
      toast({
        title: 'Report submitted',
        description: 'Thank you for keeping our community safe.',
      })
      
      onClose()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit report',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm bg-gray-900 border-white/10 text-white">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
              <Flag className="w-6 h-6 text-red-500" />
            </div>
          </div>
          <DialogTitle className="text-center">Report {userName}?</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-400">
            Please select a reason for reporting this profile:
          </p>

          <div className="space-y-2">
            {reportReasons.map((reason) => (
              <button
                key={reason}
                onClick={() => setSelectedReason(reason)}
                className={`w-full p-3 rounded-lg text-left transition-colors ${
                  selectedReason === reason
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                {reason}
              </button>
            ))}
          </div>

          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Additional details (optional)"
            className="w-full h-24 p-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-gray-500 resize-none"
          />

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            
            <Button
              onClick={handleSubmit}
              disabled={!selectedReason || isSubmitting}
              className="flex-1 bg-red-500 hover:bg-red-600"
            >
              {isSubmitting ? 'Submitting...' : 'Report'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}