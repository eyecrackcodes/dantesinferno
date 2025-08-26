'use client'

import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import type { Initiative } from '@/lib/supabase'

const COLORS = {
  active_pool: '#3b82f6', // blue
  in_progress: '#f59e0b', // amber
  blocked: '#ef4444', // red
  complete: '#10b981', // green
}

const CST_TIMEZONE = 'America/Chicago'

interface DashboardChartsProps {
  initiatives: Initiative[]
  dateRange?: { start: Date; end: Date }
}

export function DashboardCharts({ initiatives, dateRange }: DashboardChartsProps) {
  // Status distribution pie chart data
  const statusData = useMemo(() => {
    const counts = initiatives.reduce((acc, init) => {
      acc[init.status] = (acc[init.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return Object.entries(counts).map(([status, count]) => ({
      name: status.replace('_', ' '),
      value: count,
      color: COLORS[status as keyof typeof COLORS],
    }))
  }, [initiatives])

  // Score distribution bar chart
  const scoreDistribution = useMemo(() => {
    const ranges = [
      { range: '0-20', min: 0, max: 20, count: 0 },
      { range: '21-40', min: 21, max: 40, count: 0 },
      { range: '41-60', min: 41, max: 60, count: 0 },
      { range: '61-80', min: 61, max: 80, count: 0 },
      { range: '81-100', min: 81, max: 100, count: 0 },
    ]

    initiatives.forEach(init => {
      const score = Math.round(init.weighted_score)
      const range = ranges.find(r => score >= r.min && score <= r.max)
      if (range) range.count++
    })

    return ranges
  }, [initiatives])

  // Velocity chart (initiatives completed over time)
  const velocityData = useMemo(() => {
    const today = new Date()
    const thirtyDaysAgo = subDays(today, 30)
    const days = eachDayOfInterval({ start: thirtyDaysAgo, end: today })

    return days.map(day => {
      const completed = initiatives.filter(init => {
        if (!init.completed_date) return false
        const completedDate = new Date(init.completed_date)
        return format(completedDate, 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
      }).length

      return {
        date: format(toZonedTime(day, CST_TIMEZONE), 'MM/dd'),
        completed,
      }
    })
  }, [initiatives])

  // Burndown chart data
  const burndownData = useMemo(() => {
    const activeInitiatives = initiatives.filter(i => 
      i.status !== 'complete' && i.start_date && i.target_date
    )

    if (activeInitiatives.length === 0) return []

    // Find the earliest start and latest target
    const dates = activeInitiatives.flatMap(i => [
      new Date(i.start_date!),
      new Date(i.target_date!)
    ])
    
    const startDate = new Date(Math.min(...dates.map(d => d.getTime())))
    const endDate = new Date(Math.max(...dates.map(d => d.getTime())))
    
    const days = eachDayOfInterval({ start: startDate, end: endDate })
    const totalWork = activeInitiatives.length

    return days.map((day, index) => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const remaining = activeInitiatives.filter(init => {
        const start = new Date(init.start_date!)
        const target = new Date(init.target_date!)
        return day >= start && day <= target
      }).length

      const ideal = totalWork - (totalWork * (index / (days.length - 1)))

      return {
        date: format(toZonedTime(day, CST_TIMEZONE), 'MM/dd'),
        actual: remaining,
        ideal: Math.round(ideal * 10) / 10,
      }
    })
  }, [initiatives])

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Status Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Initiative Status Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value, percent }) => 
                  `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Score Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Priority Score Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={scoreDistribution}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Velocity Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Completion Velocity (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={velocityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="completed" 
                stroke="#10b981" 
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Burndown Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sprint Burndown</CardTitle>
        </CardHeader>
        <CardContent>
          {burndownData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={burndownData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="ideal" 
                  stroke="#94a3b8" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  name="Ideal"
                />
                <Line 
                  type="monotone" 
                  dataKey="actual" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Actual"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No active initiatives with dates for burndown chart
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
