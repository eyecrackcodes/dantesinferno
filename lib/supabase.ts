import { createClient } from '@supabase/supabase-js'

// Types for our database tables
export interface Initiative {
  id: string
  name: string
  description: string | null
  complexity_score: number
  timeframe_score: number
  impact_score: number
  weighted_score: number
  status: 'active_pool' | 'blocked' | 'in_progress' | 'complete'
  owner: string | null
  has_blockers: boolean
  created_at: string
  start_date: string | null
  target_date: string | null
  completed_date: string | null
  last_updated: string | null
  progress_percentage: number
}

export interface Blocker {
  id: string
  initiative_id: string
  description: string
  blocker_type: 'resource' | 'technical' | 'legal' | 'budget' | 'dependency'
  status: 'active' | 'resolved'
  created_at: string
}

export interface InitiativeWithBlockerCount extends Initiative {
  blocker_count?: number
}

export interface Comment {
  id: string
  initiative_id: string
  author: string
  comment: string
  comment_type: 'comment' | 'status_change' | 'progress_update' | 'blocker_update'
  metadata: Record<string, any>
  created_at: string
}

export interface InitiativeWithStats extends Initiative {
  comment_count?: number
  last_activity?: string
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found in environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
