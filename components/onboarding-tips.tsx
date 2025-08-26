'use client'

import { useState, useEffect } from 'react'
import { X, Lightbulb } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const tips = [
  {
    id: 'scoring',
    title: '💡 Priority Scoring',
    content: 'Initiatives are automatically ranked by impact, complexity, and timeframe. Higher scores = higher priority!',
  },
  {
    id: 'progress',
    title: '📊 Track Progress',
    content: 'Use the progress slider to update completion. Status changes automatically at 100%!',
  },
  {
    id: 'blockers',
    title: '🚧 Manage Blockers',
    content: 'Add blockers to move initiatives out of the active pool. Resolve them to bring them back.',
  },
  {
    id: 'search',
    title: '🔍 Smart Search',
    content: 'Use filters to find initiatives by status, owner, score, progress, and more.',
  },
  {
    id: 'views',
    title: '📈 Multiple Views',
    content: 'Switch between Cards, Charts, and Timeline views to see your data differently.',
  },
]

export function OnboardingTips() {
  const [currentTip, setCurrentTip] = useState(0)
  const [showTips, setShowTips] = useState(false)

  useEffect(() => {
    // Check if user has seen tips before
    const hasSeenTips = localStorage.getItem('hasSeenInitiativeTips')
    if (!hasSeenTips) {
      setShowTips(true)
    }
  }, [])

  const handleNext = () => {
    if (currentTip < tips.length - 1) {
      setCurrentTip(currentTip + 1)
    } else {
      handleClose()
    }
  }

  const handleClose = () => {
    setShowTips(false)
    localStorage.setItem('hasSeenInitiativeTips', 'true')
  }

  if (!showTips) return null

  return (
    <Card className="fixed bottom-4 right-4 w-80 p-4 shadow-lg z-50 animate-in slide-in-from-bottom-5">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-yellow-500" />
          <h3 className="font-semibold">Quick Tips</h3>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="space-y-2">
        <h4 className="font-medium text-sm">{tips[currentTip].title}</h4>
        <p className="text-sm text-muted-foreground">
          {tips[currentTip].content}
        </p>
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="flex gap-1">
          {tips.map((_, index) => (
            <div
              key={index}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                index === currentTip ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>
        
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleClose}
          >
            Skip
          </Button>
          <Button
            size="sm"
            onClick={handleNext}
          >
            {currentTip < tips.length - 1 ? 'Next' : 'Got it!'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
