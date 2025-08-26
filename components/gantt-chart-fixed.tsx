'use client'

import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  format, 
  differenceInDays, 
  startOfDay,
  endOfDay,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  isWeekend,
  isToday,
  parseISO,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays
} from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import { Calendar, CalendarDays, CalendarRange, ZoomIn, ZoomOut } from 'lucide-react'
import type { Initiative } from '@/lib/supabase'

const CST_TIMEZONE = 'America/Chicago'

type ViewMode = 'day' | 'week' | 'month' | 'year'

interface GanttChartProps {
  initiatives: Initiative[]
  startDate?: Date
  endDate?: Date
}

const STATUS_COLORS = {
  active_pool: 'bg-blue-500',
  in_progress: 'bg-amber-500',
  blocked: 'bg-red-500',
  complete: 'bg-green-500',
}

const VIEW_CONFIGS = {
  day: { width: 40, label: 'Daily View' },
  week: { width: 60, label: 'Weekly View' },
  month: { width: 120, label: 'Monthly View' },
  year: { width: 400, label: 'Yearly View' },
}

export function GanttChartFixed({ initiatives, startDate, endDate }: GanttChartProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [zoomLevel, setZoomLevel] = useState(1)

  const chartData = useMemo(() => {
    // Filter initiatives with dates
    const withDates = initiatives.filter(i => i.start_date || i.target_date)
    
    if (withDates.length === 0) return null

    // Get all dates from initiatives
    const allDates: Date[] = []
    withDates.forEach(init => {
      if (init.start_date) allDates.push(parseISO(init.start_date))
      if (init.target_date) allDates.push(parseISO(init.target_date))
    })

    // Calculate chart bounds
    let minDate = startOfDay(new Date(Math.min(...allDates.map(d => d.getTime()))))
    let maxDate = endOfDay(new Date(Math.max(...allDates.map(d => d.getTime()))))
    
    // Adjust bounds based on view mode
    if (viewMode === 'week') {
      minDate = startOfWeek(minDate)
      maxDate = endOfWeek(maxDate)
    } else if (viewMode === 'month') {
      minDate = startOfMonth(minDate)
      maxDate = endOfMonth(maxDate)
    }
    
    // Generate time intervals based on view mode
    let intervals: Date[]
    let intervalType: string
    
    switch (viewMode) {
      case 'day':
        intervals = eachDayOfInterval({ start: minDate, end: maxDate })
        intervalType = 'day'
        break
      case 'week':
        intervals = eachWeekOfInterval({ start: minDate, end: maxDate })
        intervalType = 'week'
        break
      case 'month':
        intervals = eachMonthOfInterval({ start: minDate, end: maxDate })
        intervalType = 'month'
        break
      case 'year':
        // For year view, we'll still use months but group them by year
        intervals = eachMonthOfInterval({ start: minDate, end: maxDate })
        intervalType = 'month'
        break
      default:
        intervals = eachDayOfInterval({ start: minDate, end: maxDate })
        intervalType = 'day'
    }
    
    // Process initiatives
    const processedInitiatives = withDates.map(init => {
      const startDate = init.start_date ? parseISO(init.start_date) : new Date()
      const endDate = init.target_date ? parseISO(init.target_date) : startDate
      
      // Calculate positions based on view mode
      let startOffset: number
      let duration: number
      
      if (viewMode === 'day') {
        startOffset = differenceInDays(startDate, minDate)
        duration = differenceInDays(endDate, startDate) + 1
      } else if (viewMode === 'week') {
        const startWeek = startOfWeek(startDate)
        const endWeek = startOfWeek(endDate)
        startOffset = Math.floor(differenceInDays(startWeek, minDate) / 7)
        duration = Math.floor(differenceInDays(endWeek, startWeek) / 7) + 1
      } else if (viewMode === 'month') {
        startOffset = (startDate.getFullYear() - minDate.getFullYear()) * 12 + 
                     (startDate.getMonth() - minDate.getMonth())
        duration = (endDate.getFullYear() - startDate.getFullYear()) * 12 + 
                  (endDate.getMonth() - startDate.getMonth()) + 1
      } else { // year view
        startOffset = (startDate.getFullYear() - minDate.getFullYear()) * 12 + 
                     (startDate.getMonth() - minDate.getMonth())
        duration = (endDate.getFullYear() - startDate.getFullYear()) * 12 + 
                  (endDate.getMonth() - startDate.getMonth()) + 1
      }
      
      return {
        ...init,
        startDate,
        endDate,
        startOffset,
        duration,
      }
    })

    return {
      initiatives: processedInitiatives,
      intervals,
      intervalType,
      minDate,
      maxDate,
      totalIntervals: intervals.length,
    }
  }, [initiatives, viewMode])

  if (!chartData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Project Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            No initiatives with dates to display
          </p>
        </CardContent>
      </Card>
    )
  }

  const baseWidth = VIEW_CONFIGS[viewMode].width
  const intervalWidth = baseWidth * zoomLevel
  const rowHeight = 60

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Project Timeline</CardTitle>
          <div className="flex items-center gap-2">
            {/* View Mode Buttons */}
            <div className="flex rounded-md shadow-sm">
              <Button
                size="sm"
                variant={viewMode === 'day' ? 'default' : 'outline'}
                className="rounded-r-none"
                onClick={() => setViewMode('day')}
              >
                <Calendar className="h-4 w-4 mr-1" />
                Day
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'week' ? 'default' : 'outline'}
                className="rounded-none border-l-0"
                onClick={() => setViewMode('week')}
              >
                <CalendarDays className="h-4 w-4 mr-1" />
                Week
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'month' ? 'default' : 'outline'}
                className="rounded-none border-l-0"
                onClick={() => setViewMode('month')}
              >
                <CalendarRange className="h-4 w-4 mr-1" />
                Month
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'year' ? 'default' : 'outline'}
                className="rounded-l-none border-l-0"
                onClick={() => setViewMode('year')}
              >
                <CalendarRange className="h-4 w-4 mr-1" />
                Year
              </Button>
            </div>
            
            {/* Zoom Controls */}
            <div className="flex items-center gap-1 ml-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setZoomLevel(Math.max(0.5, zoomLevel - 0.25))}
                disabled={zoomLevel <= 0.5}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium mx-2">
                {Math.round(zoomLevel * 100)}%
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setZoomLevel(Math.min(2, zoomLevel + 0.25))}
                disabled={zoomLevel >= 2}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div style={{ minWidth: `${chartData.totalIntervals * intervalWidth + 300}px` }}>
            {/* Headers */}
            <div className="flex border-b bg-muted/30 sticky top-0 z-10">
              <div className="w-[300px] flex-shrink-0 px-4 py-2 font-medium">
                Initiative
              </div>
              <div className="flex">
                {/* Render appropriate headers based on view mode */}
                {viewMode === 'year' ? (
                  // Year headers for year view
                  chartData.intervals.map((interval, i) => {
                    const year = interval.getFullYear()
                    const showYear = i === 0 || interval.getMonth() === 0
                    
                    return showYear ? (
                      <div
                        key={i}
                        className="text-sm font-medium px-2 py-2 border-l"
                        style={{ 
                          width: `${intervalWidth * chartData.intervals.filter((d, idx) => 
                            idx >= i && d.getFullYear() === year
                          ).length}px` 
                        }}
                      >
                        {year}
                      </div>
                    ) : null
                  })
                ) : viewMode === 'month' ? (
                  // Year headers for month view
                  chartData.intervals.map((interval, i) => {
                    const year = interval.getFullYear()
                    const showYear = i === 0 || interval.getMonth() === 0
                    
                    return showYear ? (
                      <div
                        key={i}
                        className="text-sm font-medium px-2 py-2 border-l"
                        style={{ 
                          width: `${intervalWidth * chartData.intervals.filter((d, idx) => 
                            idx >= i && d.getFullYear() === year
                          ).length}px` 
                        }}
                      >
                        {year}
                      </div>
                    ) : null
                  })
                ) : (
                  // Month headers for day/week view
                  chartData.intervals.map((interval, i) => {
                    const showMonth = viewMode === 'week' ? 
                      (i === 0 || interval.getDate() <= 7) :
                      (i === 0 || interval.getDate() === 1)
                    const cstDate = toZonedTime(interval, CST_TIMEZONE)
                    
                    return showMonth ? (
                      <div
                        key={i}
                        className="text-sm font-medium px-2 py-2 border-l"
                        style={{ 
                          width: viewMode === 'week' ?
                            `${intervalWidth * 4}px` : // Approximate 4 weeks per month
                            `${intervalWidth * chartData.intervals.filter((d, idx) => 
                              idx >= i && d.getMonth() === interval.getMonth() && d.getFullYear() === interval.getFullYear()
                            ).length}px` 
                        }}
                      >
                        {format(cstDate, 'MMMM yyyy')}
                      </div>
                    ) : null
                  })
                )}
              </div>
            </div>

            {/* Interval headers */}
            <div className="flex border-b">
              <div className="w-[300px] flex-shrink-0" />
              <div className="flex">
                {chartData.intervals.map((interval, i) => {
                  const cstDate = toZonedTime(interval, CST_TIMEZONE)
                  
                  return (
                    <div
                      key={i}
                      className={`text-xs text-center border-l px-1 py-2 ${
                        viewMode === 'day' && isWeekend(interval) ? 'bg-gray-50 dark:bg-gray-900' : ''
                      } ${viewMode === 'day' && isToday(interval) ? 'bg-blue-50 dark:bg-blue-950 font-bold' : ''}`}
                      style={{ width: `${intervalWidth}px` }}
                    >
                      {viewMode === 'day' ? (
                        <>
                          <div>{format(cstDate, 'd')}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {format(cstDate, 'EEE')}
                          </div>
                        </>
                      ) : viewMode === 'week' ? (
                        <>
                          <div>{format(cstDate, 'MMM d')}</div>
                          <div className="text-[10px] text-muted-foreground">
                            Week {format(cstDate, 'w')}
                          </div>
                        </>
                      ) : viewMode === 'month' ? (
                        <>
                          <div>{format(cstDate, 'MMM')}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {format(cstDate, 'yyyy')}
                          </div>
                        </>
                      ) : (
                        // Year view - show months
                        <div>{format(cstDate, 'MMM')}</div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Initiative rows */}
            {chartData.initiatives.map((init) => (
              <div 
                key={init.id} 
                className="flex border-b hover:bg-muted/10"
                style={{ height: `${rowHeight}px` }}
              >
                <div className="w-[300px] flex-shrink-0 px-4 py-3">
                  <div className="font-medium text-sm">{init.name}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {init.owner || 'Unassigned'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {init.progress_percentage}%
                    </span>
                  </div>
                </div>
                
                <div className="relative flex-1">
                  {/* Background grid */}
                  <div className="absolute inset-0 flex">
                    {chartData.intervals.map((interval, i) => (
                      <div
                        key={i}
                        className={`border-l ${
                          viewMode === 'day' && isWeekend(interval) ? 'bg-gray-50 dark:bg-gray-900' : ''
                        } ${viewMode === 'day' && isToday(interval) ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
                        style={{ width: `${intervalWidth}px` }}
                      />
                    ))}
                  </div>
                  
                  {/* Project bar */}
                  <div
                    className={`absolute top-3 h-10 rounded-md ${STATUS_COLORS[init.status]} text-white text-xs flex items-center px-2 shadow-sm transition-all duration-200`}
                    style={{
                      left: `${init.startOffset * intervalWidth}px`,
                      width: `${Math.max(intervalWidth / 2, init.duration * intervalWidth)}px`,
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-medium truncate">
                        {init.name}
                      </span>
                      <span className="ml-2 whitespace-nowrap">
                        {viewMode === 'day' ? `${init.duration}d` :
                         viewMode === 'week' ? `${init.duration}w` :
                         viewMode === 'month' ? `${init.duration}mo` :
                         `${init.duration}mo`}
                      </span>
                    </div>
                  </div>
                  
                  {/* Progress overlay */}
                  {init.progress_percentage > 0 && (
                    <div
                      className="absolute top-3 h-10 bg-black/20 rounded-md transition-all duration-200"
                      style={{
                        left: `${init.startOffset * intervalWidth}px`,
                        width: `${Math.max(intervalWidth / 2, (init.duration * intervalWidth * (100 - init.progress_percentage)) / 100)}px`,
                        marginLeft: `${(init.duration * intervalWidth * init.progress_percentage) / 100}px`,
                      }}
                    />
                  )}
                </div>
              </div>
            ))}

            {/* Today line */}
            {viewMode === 'day' && chartData.intervals.some(isToday) && (
              <div 
                className="absolute top-0 bottom-0 w-0.5 bg-blue-500 pointer-events-none z-20"
                style={{
                  left: `${300 + chartData.intervals.findIndex(isToday) * intervalWidth}px`,
                }}
              />
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded" />
            <span>Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-amber-500 rounded" />
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded" />
            <span>Blocked</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded" />
            <span>Complete</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
