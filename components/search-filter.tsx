'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Filter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Initiative } from '@/lib/supabase'

interface SearchFilterProps {
  initiatives: Initiative[]
  onFilterChange: (filtered: Initiative[]) => void
}

export function SearchFilter({ initiatives, onFilterChange }: SearchFilterProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [filters, setFilters] = useState({
    status: [] as string[],
    owner: [] as string[],
    scoreRange: [0, 100],
    progressRange: [0, 100],
    hasBlockers: null as boolean | null,
  })

  // Get unique owners
  const uniqueOwners = Array.from(new Set(initiatives.map(i => i.owner).filter(Boolean))) as string[]

  const applyFilters = useCallback(() => {
    let filtered = [...initiatives]

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(i => 
        i.name.toLowerCase().includes(term) ||
        i.description?.toLowerCase().includes(term) ||
        i.owner?.toLowerCase().includes(term)
      )
    }

    // Status filter
    if (filters.status.length > 0) {
      filtered = filtered.filter(i => filters.status.includes(i.status))
    }

    // Owner filter
    if (filters.owner.length > 0) {
      filtered = filtered.filter(i => i.owner && filters.owner.includes(i.owner))
    }

    // Score range filter
    filtered = filtered.filter(i => {
      const score = Math.round(i.weighted_score)
      return score >= filters.scoreRange[0] && score <= filters.scoreRange[1]
    })

    // Progress range filter
    filtered = filtered.filter(i => {
      const progress = i.progress_percentage || 0
      return progress >= filters.progressRange[0] && progress <= filters.progressRange[1]
    })

    // Blocker filter
    if (filters.hasBlockers !== null) {
      filtered = filtered.filter(i => i.has_blockers === filters.hasBlockers)
    }

    onFilterChange(filtered)
  }, [initiatives, searchTerm, filters, onFilterChange])

  // Apply filters on mount and when dependencies change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      applyFilters()
    }, 100)
    return () => clearTimeout(timeoutId)
  }, [applyFilters])

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
  }

  const toggleFilter = (type: 'status' | 'owner', value: string) => {
    setFilters(prev => ({
      ...prev,
      [type]: prev[type].includes(value)
        ? prev[type].filter(v => v !== value)
        : [...prev[type], value]
    }))
  }

  const clearFilters = () => {
    setSearchTerm('')
    setFilters({
      status: [],
      owner: [],
      scoreRange: [0, 100],
      progressRange: [0, 100],
      hasBlockers: null,
    })
  }

  const activeFilterCount = 
    filters.status.length + 
    filters.owner.length + 
    (filters.scoreRange[0] > 0 || filters.scoreRange[1] < 100 ? 1 : 0) +
    (filters.progressRange[0] > 0 || filters.progressRange[1] < 100 ? 1 : 0) +
    (filters.hasBlockers !== null ? 1 : 0)

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search initiatives, descriptions, or owners..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="gap-2"
        >
          <Filter className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="icon"
            onClick={clearFilters}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {showAdvanced && (
        <Card className="p-4 space-y-4">
          {/* Status Filter */}
          <div>
            <label className="text-sm font-medium mb-2 block">Status</label>
            <div className="flex flex-wrap gap-2">
              {['active_pool', 'in_progress', 'blocked', 'complete'].map(status => (
                <Badge
                  key={status}
                  variant={filters.status.includes(status) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleFilter('status', status)}
                >
                  {status.replace('_', ' ')}
                </Badge>
              ))}
            </div>
          </div>

          {/* Owner Filter */}
          {uniqueOwners.length > 0 && (
            <div>
              <label className="text-sm font-medium mb-2 block">Owner</label>
              <div className="flex flex-wrap gap-2">
                {uniqueOwners.map(owner => (
                  <Badge
                    key={owner}
                    variant={filters.owner.includes(owner) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleFilter('owner', owner)}
                  >
                    {owner}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Score Range */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Priority Score: {filters.scoreRange[0]} - {filters.scoreRange[1]}
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="range"
                min="0"
                max="100"
                value={filters.scoreRange[0]}
                onChange={(e) => {
                  setFilters(prev => ({
                    ...prev,
                    scoreRange: [Number(e.target.value), prev.scoreRange[1]]
                  }))
                }}
                className="flex-1"
              />
              <span>to</span>
              <input
                type="range"
                min="0"
                max="100"
                value={filters.scoreRange[1]}
                onChange={(e) => {
                  setFilters(prev => ({
                    ...prev,
                    scoreRange: [prev.scoreRange[0], Number(e.target.value)]
                  }))
                }}
                className="flex-1"
              />
            </div>
          </div>

          {/* Progress Range */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Progress: {filters.progressRange[0]}% - {filters.progressRange[1]}%
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={filters.progressRange[0]}
                onChange={(e) => {
                  setFilters(prev => ({
                    ...prev,
                    progressRange: [Number(e.target.value), prev.progressRange[1]]
                  }))
                }}
                className="flex-1"
              />
              <span>to</span>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={filters.progressRange[1]}
                onChange={(e) => {
                  setFilters(prev => ({
                    ...prev,
                    progressRange: [prev.progressRange[0], Number(e.target.value)]
                  }))
                }}
                className="flex-1"
              />
            </div>
          </div>

          {/* Blocker Filter */}
          <div>
            <label className="text-sm font-medium mb-2 block">Blockers</label>
            <div className="flex gap-2">
              <Badge
                variant={filters.hasBlockers === true ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => {
                  setFilters(prev => ({ ...prev, hasBlockers: prev.hasBlockers === true ? null : true }))
                }}
              >
                Has Blockers
              </Badge>
              <Badge
                variant={filters.hasBlockers === false ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => {
                  setFilters(prev => ({ ...prev, hasBlockers: prev.hasBlockers === false ? null : false }))
                }}
              >
                No Blockers
              </Badge>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
