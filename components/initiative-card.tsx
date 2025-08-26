'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ProgressSlider } from '@/components/ui/progress-slider'
import { supabase } from '@/lib/supabase'
import { BlockerForm } from './blocker-form'
import { CommentsSection } from './comments-section'
import { Shield, AlertCircle, Clock, Zap, User, Edit2, Trash2, CheckCircle2, Loader2 } from 'lucide-react'
import type { Initiative, Blocker } from '@/lib/supabase'

interface InitiativeCardProps {
  initiative: Initiative
  blockers?: Blocker[]
  onUpdate?: () => void
  onEdit?: (initiative: Initiative) => void
}

export function InitiativeCard({ initiative, blockers = [], onUpdate, onEdit }: InitiativeCardProps) {
  const [showBlockerForm, setShowBlockerForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(initiative.progress_percentage || 0)
  const [resolvingBlockers, setResolvingBlockers] = useState<Set<string>>(new Set())
  const [resolvedBlockers, setResolvedBlockers] = useState<Set<string>>(new Set())
  const [addingBlocker, setAddingBlocker] = useState(false)

  // Handle both lowercase and potential null/undefined status
  const activeBlockers = blockers.filter(b => {
    const status = b.status?.toLowerCase()
    return status === 'active' || (!status && b.id) // Default to active if no status
  })
  
  const resolvedBlockersFromDB = blockers.filter(b => {
    const status = b.status?.toLowerCase()
    return status === 'resolved'
  })

  const handleResolveBlocker = async (blockerId: string) => {
    // Start resolving animation
    setResolvingBlockers(prev => new Set(prev).add(blockerId))
    
    try {
      // First, update the blocker status
      const { data: blockerData, error: blockerError } = await supabase
        .from('blockers')
        .update({ status: 'resolved' })
        .eq('id', blockerId)
        .select()

      if (blockerError) {
        console.error('Blocker update error:', blockerError.message, blockerError.details)
        throw blockerError
      }

      if (!blockerData || blockerData.length === 0) {
        throw new Error('No data returned from blocker update')
      }

      // Check if there are any remaining active blockers
      const remainingActiveBlockers = blockers.filter(b => b.id !== blockerId && b.status === 'active').length
      
      // If no more active blockers, update initiative's has_blockers field and status
      if (remainingActiveBlockers === 0) {
        const newStatus = initiative.status === 'blocked' ? 'active_pool' : initiative.status
        const { error: initiativeError } = await supabase
          .from('initiatives')
          .update({ 
            has_blockers: false,
            status: newStatus
          })
          .eq('id', initiative.id)
          .select()

        if (initiativeError) {
          console.error('Initiative update error:', initiativeError.message, initiativeError.details)
          throw initiativeError
        }
      }

      // Mark as resolved for animation
      setResolvedBlockers(prev => new Set(prev).add(blockerId))
      
      // Wait for animation then update
      setTimeout(() => {
        onUpdate?.()
      }, 800)
      
    } catch (error) {
      console.error('Error resolving blocker:', error)
      alert('Failed to resolve blocker. Please check console for details.')
      setResolvingBlockers(prev => {
        const next = new Set(prev)
        next.delete(blockerId)
        return next
      })
    }
  }

  const handleStatusChange = async (newStatus: Initiative['status']) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('initiatives')
        .update({ status: newStatus })
        .eq('id', initiative.id)

      if (error) throw error
      onUpdate?.()
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Failed to update status')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this initiative?')) return
    
    setLoading(true)
    try {
      const { error } = await supabase
        .from('initiatives')
        .delete()
        .eq('id', initiative.id)

      if (error) throw error
      onUpdate?.()
    } catch (error) {
      console.error('Error deleting initiative:', error)
      alert('Failed to delete initiative')
    } finally {
      setLoading(false)
    }
  }

  const handleProgressChange = async (newProgress: number) => {
    setProgress(newProgress)
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('initiatives')
        .update({ progress_percentage: newProgress })
        .eq('id', initiative.id)
        .select()

      if (error) {
        console.error('Supabase error:', error.message, error.details, error.hint)
        throw error
      }
      
      if (!data || data.length === 0) {
        console.error('No data returned from update')
        throw new Error('Update failed - no data returned')
      }

      onUpdate?.()
    } catch (error) {
      console.error('Error updating progress:', error)
      setProgress(initiative.progress_percentage || 0) // Revert on error
      // Show user-friendly error message
      alert('Failed to update progress. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: Initiative['status']) => {
    switch (status) {
      case 'active_pool': return 'secondary'
      case 'in_progress': return 'default'
      case 'blocked': return 'destructive'
      case 'complete': return 'outline'
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 40) return 'text-green-600 font-bold'
    if (score >= 30) return 'text-yellow-600'
    return 'text-gray-600'
  }

  return (
    <Card className={initiative.has_blockers ? 'border-destructive' : ''}>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{initiative.name}</CardTitle>
            {initiative.description && (
              <CardDescription className="mt-1">{initiative.description}</CardDescription>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-2xl ${getScoreColor(initiative.weighted_score)}`}>
              {Math.round(initiative.weighted_score)}
            </span>
            <Badge variant={getStatusColor(initiative.status)}>
              {initiative.status.replace('_', ' ')}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-muted-foreground" />
            <span>Impact: {initiative.impact_score}/5</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span>Complexity: {initiative.complexity_score}/5</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>Timeframe: {initiative.timeframe_score}/5</span>
          </div>
        </div>

        {initiative.owner && (
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span>{initiative.owner}</span>
          </div>
        )}

        {/* Progress Slider */}
        <div className="py-2">
          <ProgressSlider
            value={progress}
            onChange={handleProgressChange}
            disabled={loading || initiative.status === 'complete'}
          />
        </div>

        {activeBlockers.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-destructive" />
              Blockers ({activeBlockers.length})
            </h4>
            {/* Show celebration when all blockers are being resolved */}
            {activeBlockers.every(b => resolvedBlockers.has(b.id)) && activeBlockers.length > 0 && (
              <div className="bg-green-100 dark:bg-green-900/20 p-3 rounded-md flex items-center gap-2 animate-in slide-in-from-top duration-500">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                  All blockers resolved! 🎉 Initiative is now unblocked.
                </span>
              </div>
            )}
            {activeBlockers.map((blocker) => {
              const isResolving = resolvingBlockers.has(blocker.id)
              const isResolved = resolvedBlockers.has(blocker.id)
              
              return (
                <div 
                  key={blocker.id} 
                  className={`
                    flex items-center justify-between p-3 rounded-md transition-all duration-500
                    ${isResolved 
                      ? 'bg-green-100 dark:bg-green-900/20 scale-95 opacity-75' 
                      : isResolving 
                        ? 'bg-yellow-100 dark:bg-yellow-900/20 animate-pulse' 
                        : 'bg-destructive/10'
                    }
                  `}
                >
                  <div className="text-sm flex-1 flex items-center gap-2">
                    {isResolved && (
                      <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 animate-checkmark" />
                    )}
                    <div>
                      <span className={`font-medium ${isResolved ? 'line-through text-muted-foreground' : ''}`}>
                        {blocker.description}
                      </span>
                      <Badge 
                        variant={isResolved ? "secondary" : "outline"} 
                        className="ml-2 text-xs"
                      >
                        {blocker.blocker_type}
                      </Badge>
                    </div>
                  </div>
                  {!isResolved && (
                    <Button
                      size="sm"
                      variant={isResolving ? "secondary" : "outline"}
                      onClick={() => handleResolveBlocker(blocker.id)}
                      disabled={isResolving || loading}
                      className="ml-2 shrink-0 bg-background transition-all hover:scale-105"
                    >
                      {isResolving ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          Resolving...
                        </>
                      ) : (
                        'Resolve'
                      )}
                    </Button>
                  )}
                  {isResolved && (
                    <span className="text-sm font-medium text-green-600 dark:text-green-400 animate-in slide-in-from-right duration-300">
                      Resolved!
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowBlockerForm(!showBlockerForm)}
          >
            {showBlockerForm ? 'Cancel' : 'Add Blocker'}
          </Button>
          
          {initiative.status === 'active_pool' && !initiative.has_blockers && (
            <Button
              size="sm"
              onClick={() => handleStatusChange('in_progress')}
              disabled={loading}
            >
              Start Work
            </Button>
          )}
          
          {initiative.status === 'in_progress' && (
            <Button
              size="sm"
              variant="default"
              onClick={() => handleStatusChange('complete')}
              disabled={loading}
            >
              Mark Complete
            </Button>
          )}

          <div className="ml-auto flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit?.(initiative)}
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDelete}
              disabled={loading}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {showBlockerForm && (
          <BlockerForm
            initiativeId={initiative.id}
            onSuccess={() => {
              setShowBlockerForm(false)
              setAddingBlocker(true)
              // Show a brief success animation
              setTimeout(() => {
                setAddingBlocker(false)
                onUpdate?.()
              }, 500)
            }}
          />
        )}

        {/* Show loading state when blocker is being added */}
        {addingBlocker && (
          <div className="flex items-center gap-2 p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-md animate-pulse">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Adding blocker...</span>
          </div>
        )}

                {/* Show resolved blockers history */}
        {resolvedBlockersFromDB.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors">
              View resolved blockers ({resolvedBlockersFromDB.length})
            </summary>
            <div className="mt-2 space-y-2">
              {resolvedBlockersFromDB.map((blocker) => (
                <div 
                  key={blocker.id} 
                  className="flex items-center gap-2 p-2 bg-muted/50 rounded-md text-sm"
                >
                  <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
                  <span className="line-through text-muted-foreground flex-1">
                    {blocker.description}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    {blocker.blocker_type}
                  </Badge>
                </div>
              ))}
            </div>
          </details>
        )}

        {/* Comments Section */}
        <CommentsSection
          initiativeId={initiative.id}
          onCommentAdded={onUpdate}
        />
      </CardContent>
    </Card>
  )
}
