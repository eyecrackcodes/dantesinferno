'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { InitiativeForm } from '@/components/initiative-form'
import { InitiativeCard } from '@/components/initiative-card'
import { DashboardCharts } from '@/components/dashboard-charts'
import { GanttChartFixed } from '@/components/gantt-chart-fixed'
import { SearchFilter } from '@/components/search-filter'
import { OnboardingTips } from '@/components/onboarding-tips'
import { CSTDateRangePicker } from '@/components/ui/date-picker'
import { supabase } from '@/lib/supabase'
import { Plus, RefreshCw, BarChart3, Calendar, HelpCircle } from 'lucide-react'
import { subDays } from 'date-fns'
import type { Initiative, Blocker } from '@/lib/supabase'

export default function Home() {
  const [showForm, setShowForm] = useState(false)
  const [editingInitiative, setEditingInitiative] = useState<Initiative | null>(null)
  const [view, setView] = useState<'cards' | 'charts' | 'gantt'>('cards')
  const [dateRange, setDateRange] = useState({
    start: subDays(new Date(), 30),
    end: new Date()
  })
  const [filteredInitiatives, setFilteredInitiatives] = useState<Initiative[]>([])

  // Fetch initiatives
  const { data: initiatives = [], isLoading, refetch } = useQuery({
    queryKey: ['initiatives'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('initiatives')
        .select('*')
        .order('weighted_score', { ascending: false })

      if (error) throw error
      return data as Initiative[]
    },
  })

  // Fetch blockers
  const { data: blockers = [], refetch: refetchBlockers } = useQuery({
    queryKey: ['blockers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blockers')
        .select('*')

      if (error) throw error
      return data as Blocker[]
    },
  })



  // Group blockers by initiative
  const blockersByInitiative = blockers.reduce((acc, blocker) => {
    if (!acc[blocker.initiative_id]) acc[blocker.initiative_id] = []
    acc[blocker.initiative_id].push(blocker)
    return acc
  }, {} as Record<string, Blocker[]>)

  const handleFormSuccess = () => {
    setShowForm(false)
    setEditingInitiative(null)
    refetch()
    refetchBlockers()
  }

  const handleEdit = (initiative: Initiative) => {
    setEditingInitiative(initiative)
    setShowForm(true)
  }

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('initiatives-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'initiatives' },
        () => {
          refetch() // Refetch initiatives
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blockers' },
        () => {
          refetchBlockers() // Refetch blockers specifically
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [refetch, refetchBlockers])

  return (
    <main className="container mx-auto p-4 max-w-6xl">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold mb-2">Initiative Priority Tracker</h1>
          <p className="text-muted-foreground">
            Automatically prioritize projects based on impact, complexity, and timeframe
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open('/USER_GUIDE.md', '_blank')}
          className="gap-2"
        >
          <HelpCircle className="h-4 w-4" />
          User Guide
        </Button>
      </div>

      <div className="mb-6 space-y-4">
        {/* Search and Filter - show in cards view */}
        {view === 'cards' && (
          <SearchFilter 
            initiatives={initiatives}
            onFilterChange={setFilteredInitiatives}
          />
        )}
        
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={() => {
              setShowForm(!showForm)
              if (showForm) setEditingInitiative(null)
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'Cancel' : 'Add Initiative'}
          </Button>

          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>

          {/* View Switcher */}
          <div className="flex gap-2">
            <Button
              variant={view === 'cards' ? 'default' : 'outline'}
              onClick={() => setView('cards')}
              size="sm"
            >
              Cards
            </Button>
            <Button
              variant={view === 'charts' ? 'default' : 'outline'}
              onClick={() => setView('charts')}
              size="sm"
              className="gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              Charts
            </Button>
            <Button
              variant={view === 'gantt' ? 'default' : 'outline'}
              onClick={() => setView('gantt')}
              size="sm"
              className="gap-2"
            >
              <Calendar className="h-4 w-4" />
              Timeline
            </Button>
          </div>


        </div>

        {/* Date Range Picker for charts/gantt views */}
        {(view === 'charts' || view === 'gantt') && (
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">Date Range (CST):</span>
            <CSTDateRangePicker
              startDate={dateRange.start}
              endDate={dateRange.end}
              onStartDateChange={(date) => setDateRange(prev => ({ ...prev, start: date || subDays(new Date(), 30) }))}
              onEndDateChange={(date) => setDateRange(prev => ({ ...prev, end: date || new Date() }))}
              className="max-w-md"
            />
          </div>
        )}
      </div>

      {showForm && (
        <div className="mb-8">
          <InitiativeForm 
            onSuccess={handleFormSuccess} 
            editingInitiative={editingInitiative}
          />
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-8">Loading initiatives...</div>
      ) : view === 'cards' ? (
        filteredInitiatives.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No matching initiatives found.
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredInitiatives.map((initiative) => (
              <InitiativeCard
                key={initiative.id}
                initiative={initiative}
                blockers={blockersByInitiative[initiative.id] || []}
                onUpdate={() => {
                  refetch()
                  refetchBlockers()
                }}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )
      ) : view === 'charts' ? (
        <DashboardCharts 
          initiatives={initiatives} 
          dateRange={dateRange}
        />
            ) : view === 'gantt' ? (
        <GanttChartFixed 
          initiatives={initiatives} 
          startDate={dateRange.start}
          endDate={dateRange.end}
        />
      ) : null}

      <div className="mt-12 p-6 bg-muted rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Scoring Guide</h2>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div>
            <h3 className="font-medium mb-2">Impact (50% weight)</h3>
            <ul className="space-y-1 text-muted-foreground">
              <li>5 - Game-changer</li>
              <li>4 - Major benefit</li>
              <li>3 - Moderate</li>
              <li>2 - Minor</li>
              <li>1 - Minimal</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium mb-2">Complexity (20% weight)</h3>
            <ul className="space-y-1 text-muted-foreground">
              <li>5 - Very Easy</li>
              <li>4 - Easy</li>
              <li>3 - Medium</li>
              <li>2 - Hard</li>
              <li>1 - Very Hard</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium mb-2">Timeframe (30% weight)</h3>
            <ul className="space-y-1 text-muted-foreground">
              <li>5 - &lt; 1 week</li>
              <li>4 - 2-3 weeks</li>
              <li>3 - 1 month</li>
              <li>2 - 2-3 months</li>
              <li>1 - 3+ months</li>
            </ul>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Score = (Impact × 0.5) + (5/Timeframe × 0.3) + (5/Complexity × 0.2) × 10
        </p>
      </div>

      {/* Onboarding Tips */}
      <OnboardingTips />
    </main>
  )
}