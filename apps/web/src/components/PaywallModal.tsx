'use client'

import { Crown, Check } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface PaywallModalProps {
  isOpen: boolean
  onClose: () => void
}

export function PaywallModal({ isOpen, onClose }: PaywallModalProps) {
  const plans = [
    {
      name: 'Basic',
      price: '$9.99',
      period: '/month',
      features: [
        'Unlimited swipes',
        'See who liked you',
        '5 video messages/day',
      ],
      highlighted: false,
    },
    {
      name: 'Premium',
      price: '$19.99',
      period: '/month',
      features: [
        'Everything in Basic',
        'Unlimited video messages',
        'Priority matching',
        'Read receipts',
        'Profile boosts',
      ],
      highlighted: true,
    },
  ]

  const handleSubscribe = (plan: string) => {
    // In production, integrate with RevenueCat/Stripe
    console.log('Subscribing to:', plan)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-gray-900 border-white/10 text-white">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 flex items-center justify-center">
              <Crown className="w-8 h-8 text-rose-500" />
            </div>
          </div>
          <DialogTitle className="text-2xl">Upgrade to Continue</DialogTitle>
          <p className="text-gray-400 mt-2">
            Get unlimited access to video dating
          </p>
        </DialogHeader>

        <div className="space-y-4 mt-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`p-4 rounded-xl border ${
                plan.highlighted
                  ? 'border-rose-500 bg-rose-500/10'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lg">{plan.name}</h3>
                  <div className="flex items-baseline">
                    <span className="text-2xl font-bold">{plan.price}</span>
                    <span className="text-gray-400">{plan.period}</span>
                  </div>
                </div>
                
                {plan.highlighted && (
                  <span className="px-2 py-1 rounded-full bg-rose-500 text-xs font-medium">
                    Popular
                  </span>
                )}
              </div>

              <ul className="space-y-2 mb-4">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-rose-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleSubscribe(plan.name.toLowerCase())}
                className={`w-full ${
                  plan.highlighted
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                Subscribe to {plan.name}
              </Button>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          Cancel anytime. Subscription automatically renews.
        </p>
      </DialogContent>
    </Dialog>
  )
}