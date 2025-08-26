'use client'

import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  format, 
  differenceInDays, 
  startOfDay, 
  addDays, 
  isWeekend,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday
} from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import { ChevronLeft, ChevronRight, Calendar, ZoomIn, ZoomOut, Maximize2, AlertCircle } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { Initiative } from '@/lib/supabase'

const CST_TIMEZONE = 'America/Chicago'

interface GanttChartProps {
  initiatives: Initiative[]
  startDate?: Date
  endDate?: Date
}

const STATUS_COLORS = {
  active_pool: { bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  in_progress: { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  blocked: { bg: 'bg-red-500', light: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  complete: { bg: 'bg-green-500', light: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
}

type ViewMode = 'day' | 'week' | 'month' | 'extended'

export function GanttChartV2({ initiatives, startDate, endDate }: GanttChartProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [hoveredInitiative, setHoveredInitiative] = useState<string | null>(null)
  const [selectedInitiative, setSelectedInitiative] = useState<string | null>(null)

  const chartData = useMemo(() => {
    // Filter initiatives with dates
    const withDates = initiatives.filter(i => i.start_date || i.target_date)
    
    if (withDates.length === 0) return { initiatives: [], dates: [], totalDays: 0, months: [] }

    // Determine chart bounds - always include all initiative dates
    const allDates = withDates.flatMap(i => [
      i.start_date ? new Date(i.start_date) : null,
      i.target_date ? new Date(i.target_date) : null,
      i.completed_date ? new Date(i.completed_date) : null,
    ].filter(Boolean)) as Date[]

    // Calculate the natural bounds from the data
    const dataMinDate = new Date(Math.min(...allDates.map(d => d.getTime())))
    const dataMaxDate = new Date(Math.max(...allDates.map(d => d.getTime())))
    
    // Use provided dates as suggestions, but ensure we include all initiative dates
    const minDate = startDate && startDate < dataMinDate ? startDate : dataMinDate
    const maxDate = endDate && endDate > dataMaxDate ? endDate : dataMaxDate
    
    // Adjust bounds based on view mode
    let chartStart = startOfDay(minDate)
    let chartEnd = startOfDay(maxDate)

    if (viewMode === 'week') {
      chartStart = startOfWeek(chartStart)
      chartEnd = endOfWeek(chartEnd)
    } else if (viewMode === 'month') {
      chartStart = startOfMonth(chartStart)
      chartEnd = startOfMonth(addDays(chartEnd, 31)) // Next month start
    } else if (viewMode === 'extended') {
      // For extended view, show from earliest start to latest deadline
      chartStart = startOfWeek(chartStart)
      // Ensure we show at least 3 months ahead for planning
      const threeMonthsFromNow = addDays(new Date(), 90)
      chartEnd = endOfWeek(chartEnd > threeMonthsFromNow ? chartEnd : threeMonthsFromNow)
    }

    const totalDays = differenceInDays(chartEnd, chartStart) + 1
    const days = eachDayOfInterval({ start: chartStart, end: chartEnd })

    // Generate date headers based on view mode
    const dates = days.map((date, i) => {
      const cstDate = toZonedTime(date, CST_TIMEZONE)
      let label = ''
      let showLabel = false

      if (viewMode === 'day' || viewMode === 'extended') {
        label = format(cstDate, 'M/d')
        showLabel = true
      } else if (viewMode === 'week') {
        label = format(cstDate, 'MM/dd')
        showLabel = date.getDay() === 0 // Show on Sundays
      } else if (viewMode === 'month') {
        label = format(cstDate, 'dd')
        showLabel = date.getDate() === 1 || date.getDate() === 15 // 1st and 15th
        // Also show year change
        if (i > 0 && date.getFullYear() !== days[i-1].getFullYear()) {
          label = format(cstDate, 'MMM dd, yyyy')
          showLabel = true
        }
      }

      return {
        date,
        label,
        showLabel,
        isWeekend: isWeekend(date),
        isToday: isToday(date),
        dayOfWeek: format(cstDate, 'EEE'),
      }
    })

    // Group by months for month headers
    const months = dates.reduce((acc, dateInfo, i) => {
      const monthKey = format(dateInfo.date, 'yyyy-MM')
      const year = dateInfo.date.getFullYear()
      const prevYear = i > 0 ? dates[i-1].date.getFullYear() : year
      
      if (!acc.find(m => m.key === monthKey)) {
        // Show year in label if it's January or first month of a new year
        const showYear = dateInfo.date.getMonth() === 0 || year !== prevYear
        const label = showYear ? format(dateInfo.date, 'MMMM yyyy') : format(dateInfo.date, 'MMMM')
        
        acc.push({
          key: monthKey,
          label,
          startIndex: i,
          days: 1,
          isNewYear: year !== prevYear
        })
      } else {
        acc[acc.length - 1].days++
      }
      return acc
    }, [] as Array<{ key: string; label: string; startIndex: number; days: number; isNewYear: boolean }>)

    // Process initiatives with progress
    const processedInitiatives = withDates.map(init => {
      const start = init.start_date ? new Date(init.start_date) : new Date()
      const end = init.target_date ? new Date(init.target_date) : 
                  init.completed_date ? new Date(init.completed_date) : 
                  addDays(start, 7) // Default 1 week duration

      const actualEnd = init.completed_date ? new Date(init.completed_date) : end
      const today = new Date()



      const startOffset = Math.max(0, differenceInDays(start, chartStart))
      const endOffset = differenceInDays(end, chartStart)
      const duration = differenceInDays(end, start) + 1
      const actualDuration = differenceInDays(actualEnd, start) + 1
      const daysPassed = Math.max(0, differenceInDays(today, start))
      const progressDays = Math.min(daysPassed, actualDuration)

      // Calculate width based on the actual position in the chart
      const width = ((endOffset - startOffset + 1) / totalDays) * 100
      const actualWidth = (actualDuration / totalDays) * 100
      const progressWidth = (progressDays / totalDays) * 100
      const left = (startOffset / totalDays) * 100

      // Calculate if on track
      const expectedProgress = init.status === 'complete' ? 100 : 
        Math.min(100, (daysPassed / duration) * 100)
      const actualProgress = init.progress_percentage || 0
      const isOnTrack = actualProgress >= expectedProgress - 10 // 10% tolerance

      // Ensure width calculations are correct even if end date is beyond chart
      const clampedWidth = Math.min(width, 100 - left)
      const clampedActualWidth = Math.min(actualWidth, 100 - left)
      const clampedProgressWidth = Math.min(progressWidth, 100 - left)



      return {
        ...init,
        startOffset,
        duration,
        actualDuration,
        width: clampedWidth,
        actualWidth: clampedActualWidth,
        progressWidth: clampedProgressWidth,
        left,
        isOverdue: init.status !== 'complete' && end < today,
        isOnTrack,
        startDate: start,
        endDate: end,
        actualEndDate: actualEnd,
        daysPassed,
        daysRemaining: Math.max(0, differenceInDays(end, today)),
      }
    })

    return {
      initiatives: processedInitiatives,
      dates,
      months,
      totalDays,
      chartStart,
      chartEnd,
    }
  }, [initiatives, startDate, endDate, viewMode])

  const getColumnWidth = () => {
    switch (viewMode) {
      case 'day': return 50
      case 'week': return 30
      case 'month': return 15
      case 'extended': return 25
    }
  }

  if (chartData.initiatives.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Project Timeline (Enhanced Gantt Chart)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            No initiatives with dates to display
          </p>
        </CardContent>
      </Card>
    )
  }

  const isExtended = chartData.chartEnd > (endDate || new Date())

  return (
    <TooltipProvider>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle>Project Timeline (Enhanced Gantt Chart)</CardTitle>
            {isExtended && (
              <Tooltip>
                <TooltipTrigger>
                  <Badge variant="outline" className="gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Extended View
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Timeline extends to {format(chartData.chartEnd, 'MMM dd, yyyy')} to show all project deadlines</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={viewMode === 'day' ? 'default' : 'outline'}
            onClick={() => setViewMode('day')}
          >
            Day
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'week' ? 'default' : 'outline'}
            onClick={() => setViewMode('week')}
          >
            Week
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'month' ? 'default' : 'outline'}
            onClick={() => setViewMode('month')}
          >
            Month
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'extended' ? 'default' : 'outline'}
            onClick={() => setViewMode('extended')}
            className="gap-1"
          >
            <Maximize2 className="h-3 w-3" />
            Extended
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div style={{ minWidth: '1000px' }}>
            {/* Month headers */}
            {(viewMode === 'week' || viewMode === 'month' || viewMode === 'extended') && (
              <div className="flex border-b bg-muted/30">
                <div className="w-64 flex-shrink-0" />
                <div className="flex">
                  {chartData.months.map((month) => (
                    <div
                      key={month.key}
                      className={`text-sm font-medium text-center py-2 px-2 border-l ${
                        month.isNewYear ? 'border-l-2 border-l-primary' : ''
                      }`}
                      style={{ width: `${month.days * getColumnWidth()}px` }}
                    >
                      {month.label}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Date headers */}
            <div className="flex border-b mb-6">
              <div className="w-64 flex-shrink-0 px-4 py-3 font-medium text-sm text-muted-foreground">
                Initiative
              </div>
              <div className="flex">
                {chartData.dates.map((date, i) => (
                  <div
                    key={i}
                    className={`text-xs text-center border-l relative ${
                      date.isWeekend ? 'bg-gray-50 dark:bg-gray-900' : ''
                    } ${date.isToday ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
                    style={{ width: `${getColumnWidth()}px` }}
                  >
                    {date.isToday && (
                      <div className="absolute inset-0 border-2 border-blue-500 pointer-events-none z-10" />
                    )}
                    {date.showLabel && (
                      <div className={viewMode === 'extended' ? 'py-1' : 'py-2'}>
                        <div className={`font-medium ${viewMode === 'extended' ? 'text-[11px]' : ''}`}>
                          {date.label}
                        </div>
                        {(viewMode === 'day' || viewMode === 'extended') && (
                          <div className="text-[10px] text-muted-foreground">
                            {date.dayOfWeek}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Initiative rows */}
            {chartData.initiatives.map((init) => (
              <div 
                key={init.id} 
                className={`flex items-center py-4 transition-colors border-b border-border/50 ${
                  hoveredInitiative === init.id ? 'bg-muted/30' : ''
                } ${selectedInitiative === init.id ? 'bg-muted/50' : ''}`}
                onMouseEnter={() => setHoveredInitiative(init.id)}
                onMouseLeave={() => setHoveredInitiative(null)}
                onClick={() => setSelectedInitiative(init.id === selectedInitiative ? null : init.id)}
              >
                <div className="w-64 flex-shrink-0 px-4 py-2">
                  <div className="font-medium text-sm mb-1">{init.name}</div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="text-xs">
                      {init.owner || 'Unassigned'}
                    </Badge>
                    <span className={`text-xs font-medium ${init.isOnTrack ? 'text-green-600' : 'text-amber-600'}`}>
                      {init.progress_percentage}%
                    </span>
                    {init.isOverdue && (
                      <Badge variant="destructive" className="text-xs">
                        Overdue
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex-1 relative h-16">
                  {/* Background grid */}
                  <div className="absolute inset-0 flex">
                    {chartData.dates.map((date, i) => (
                      <div
                        key={i}
                        className={`border-l ${
                          date.isWeekend ? 'bg-gray-50 dark:bg-gray-900' : ''
                        } ${date.isToday ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
                        style={{ width: `${getColumnWidth()}px` }}
                      />
                    ))}
                  </div>
                  
                  {/* Full duration bar (shows total project span) */}
                  <div
                    className={`absolute top-3 h-10 rounded-md ${
                      STATUS_COLORS[init.status].light
                    } ${STATUS_COLORS[init.status].border} border-2`}
                    style={{
                      left: `${init.left}%`,
                      width: `${init.width}%`,
                    }}
                  />

                  {/* Progress bar with tooltip */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        className={`absolute top-3 h-10 rounded-md flex items-center px-2 text-xs text-white font-medium cursor-pointer transition-all ${
                          STATUS_COLORS[init.status].bg
                        } ${init.isOverdue ? 'ring-2 ring-red-600 ring-offset-1' : ''}`}
                        style={{
                          left: `${init.left}%`,
                          width: `${Math.max(2, (init.width * init.progress_percentage) / 100)}%`, // Min 2% width for visibility
                        }}
                      >
                        {hoveredInitiative === init.id && (
                          <span className="whitespace-nowrap">
                            {init.duration}d ({init.progress_percentage}%)
                          </span>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="space-y-1">
                        <p className="font-medium">{init.name}</p>
                        <p>Duration: {init.duration} days</p>
                        <p>Progress: {init.progress_percentage}%</p>
                        <p>Days Remaining: {init.daysRemaining}</p>
                        {init.isOverdue && <p className="text-red-500">Overdue!</p>}
                      </div>
                    </TooltipContent>
                  </Tooltip>

                  {/* Milestone markers */}
                  {init.progress_percentage === 100 && (
                    <div
                      className="absolute top-3 w-10 h-10 bg-green-600 rounded-full flex items-center justify-center shadow-md"
                      style={{
                        left: `${init.left + init.actualWidth - 2}%`,
                      }}
                    >
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Today line */}
            <div className="relative h-4">
              <div className="absolute inset-0 flex">
                {chartData.dates.map((date, i) => (
                  <div
                    key={i}
                    className="border-l"
                    style={{ width: `${getColumnWidth()}px` }}
                  >
                    {date.isToday && (
                      <div className="absolute top-0 bottom-0 w-0.5 bg-blue-500 -left-px" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Compact Legend */}
            <details className="mt-6">
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors py-2">
                View Legend
              </summary>
              <div className="mt-2 pt-2 border-t grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded" />
                  <span>Active</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-amber-500 rounded" />
                  <span>In Progress</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded" />
                  <span>Blocked</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded" />
                  <span>Complete</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 border-2 border-red-600 rounded" />
                  <span>Overdue</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-3 bg-gray-300 rounded opacity-50" />
                  <span>Planned</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-3 bg-blue-500 rounded" />
                  <span>Progress</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-0.5 h-3 bg-blue-500" />
                  <span>Today</span>
                </div>
              </div>
            </details>

            {/* Selected Initiative Details */}
            {selectedInitiative && (
              <div className="mt-4 p-4 bg-muted rounded-md">
                {(() => {
                  const init = chartData.initiatives.find(i => i.id === selectedInitiative)
                  if (!init) return null
                  return (
                    <div className="space-y-2">
                      <h4 className="font-medium">{init.name}</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Start:</span>{' '}
                          {format(init.startDate, 'MMM dd, yyyy')}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Target:</span>{' '}
                          {format(init.endDate, 'MMM dd, yyyy')}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Progress:</span>{' '}
                          {init.progress_percentage}%
                        </div>
                        <div>
                          <span className="text-muted-foreground">Days Remaining:</span>{' '}
                          {init.daysRemaining}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Score:</span>{' '}
                          {Math.round(init.weighted_score)}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Status:</span>{' '}
                          <Badge variant="outline" className="text-xs">
                            {init.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div>
                          <span className="text-muted-foreground">On Track:</span>{' '}
                          <span className={init.isOnTrack ? 'text-green-600' : 'text-amber-600'}>
                            {init.isOnTrack ? 'Yes' : 'Behind Schedule'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
    </TooltipProvider>
  )
}
