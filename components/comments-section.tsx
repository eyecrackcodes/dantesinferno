'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import { MessageSquare, Clock, TrendingUp, AlertCircle, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/lib/supabase'
import type { Comment } from '@/lib/supabase'

const CST_TIMEZONE = 'America/Chicago'

interface CommentsSectionProps {
  initiativeId: string
  onCommentAdded?: () => void
}

export function CommentsSection({ initiativeId, onCommentAdded }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [author, setAuthor] = useState('')
  const [loading, setLoading] = useState(false)
  const [showComments, setShowComments] = useState(false)

  useEffect(() => {
    if (showComments) {
      fetchComments()
      
      // Subscribe to new comments
      const channel = supabase
        .channel(`comments-${initiativeId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'initiative_comments',
            filter: `initiative_id=eq.${initiativeId}`
          },
          () => fetchComments()
        )
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    }
  }, [initiativeId, showComments])

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('initiative_comments')
      .select('*')
      .eq('initiative_id', initiativeId)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setComments(data)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !author.trim()) return

    setLoading(true)
    const { error } = await supabase
      .from('initiative_comments')
      .insert({
        initiative_id: initiativeId,
        author: author.trim(),
        comment: newComment.trim(),
        comment_type: 'comment'
      })

    if (!error) {
      setNewComment('')
      onCommentAdded?.()
    }
    setLoading(false)
  }

  const getCommentIcon = (type: Comment['comment_type']) => {
    switch (type) {
      case 'status_change': return <Clock className="h-4 w-4" />
      case 'progress_update': return <TrendingUp className="h-4 w-4" />
      case 'blocker_update': return <AlertCircle className="h-4 w-4" />
      default: return <MessageSquare className="h-4 w-4" />
    }
  }

  const getCommentTypeColor = (type: Comment['comment_type']) => {
    switch (type) {
      case 'status_change': return 'secondary'
      case 'progress_update': return 'default'
      case 'blocker_update': return 'destructive'
      default: return 'outline'
    }
  }

  return (
    <div className="border-t pt-4">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowComments(!showComments)}
        className="w-full justify-between"
      >
        <span className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4" />
          Comments & Activity ({comments.length})
        </span>
        <span>{showComments ? '−' : '+'}</span>
      </Button>

      {showComments && (
        <div className="mt-4 space-y-4">
          {/* Comment Form */}
          <form onSubmit={handleSubmit} className="space-y-2">
            {!author && (
              <input
                type="text"
                placeholder="Your name"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-md"
                required
              />
            )}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border rounded-md"
                disabled={loading}
              />
              <Button
                type="submit"
                size="sm"
                disabled={loading || !newComment.trim() || !author.trim()}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>

          {/* Comments List */}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No comments yet. Be the first!
              </p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-3 text-sm">
                  <div className="flex-shrink-0 mt-1">
                    {getCommentIcon(comment.comment_type)}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{comment.author}</span>
                      <Badge variant={getCommentTypeColor(comment.comment_type)} className="text-xs">
                        {comment.comment_type.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(toZonedTime(new Date(comment.created_at), CST_TIMEZONE), 'MMM d, h:mm a')} CST
                      </span>
                    </div>
                    <p className="text-muted-foreground">{comment.comment}</p>
                    {comment.metadata && Object.keys(comment.metadata).length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {comment.metadata.old_status && comment.metadata.new_status && (
                          <span>
                            {comment.metadata.old_status} → {comment.metadata.new_status}
                          </span>
                        )}
                        {comment.metadata.old_progress !== undefined && comment.metadata.new_progress !== undefined && (
                          <span>
                            {comment.metadata.old_progress}% → {comment.metadata.new_progress}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
