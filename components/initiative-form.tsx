'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CSTDatePicker } from '@/components/ui/date-picker'
import { ProgressSlider } from '@/components/ui/progress-slider'
import { supabase } from '@/lib/supabase'
import type { Initiative } from '@/lib/supabase'

interface InitiativeFormProps {
  onSuccess?: () => void
  editingInitiative?: Initiative | null
}

export function InitiativeForm({ onSuccess, editingInitiative }: InitiativeFormProps) {
  const [formData, setFormData] = useState({
    name: editingInitiative?.name || '',
    description: editingInitiative?.description || '',
    complexity_score: editingInitiative?.complexity_score || 3,
    timeframe_score: editingInitiative?.timeframe_score || 3,
    impact_score: editingInitiative?.impact_score || 3,
    owner: editingInitiative?.owner || '',
    status: editingInitiative?.status || 'active_pool' as Initiative['status'],
    start_date: editingInitiative?.start_date ? new Date(editingInitiative.start_date) : null,
    target_date: editingInitiative?.target_date ? new Date(editingInitiative.target_date) : null,
    progress_percentage: editingInitiative?.progress_percentage || 0,
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const dataToSave = {
        ...formData,
        start_date: formData.start_date?.toISOString() || null,
        target_date: formData.target_date?.toISOString() || null,
      }

      if (editingInitiative) {
        const { error } = await supabase
          .from('initiatives')
          .update(dataToSave)
          .eq('id', editingInitiative.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('initiatives')
          .insert(dataToSave)

        if (error) throw error
      }

      // Reset form
      setFormData({
        name: '',
        description: '',
        complexity_score: 3,
        timeframe_score: 3,
        impact_score: 3,
        owner: '',
        status: 'active_pool',
        start_date: null,
        target_date: null,
        progress_percentage: 0,
      })

      onSuccess?.()
    } catch (error) {
      console.error('Error saving initiative:', error)
      alert('Failed to save initiative')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editingInitiative ? 'Edit' : 'Add New'} Initiative</CardTitle>
        <CardDescription>
          Score each dimension from 1-5 to calculate priority
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              type="text"
              required
              className="w-full px-3 py-2 border rounded-md"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              className="w-full px-3 py-2 border rounded-md"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Impact (1-5)
                <span className="block text-xs text-muted-foreground">5 = Game-changer</span>
              </label>
              <input
                type="number"
                min="1"
                max="5"
                required
                className="w-full px-3 py-2 border rounded-md"
                value={formData.impact_score}
                onChange={(e) => setFormData({ ...formData, impact_score: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Complexity (1-5)
                <span className="block text-xs text-muted-foreground">5 = Very Easy</span>
              </label>
              <input
                type="number"
                min="1"
                max="5"
                required
                className="w-full px-3 py-2 border rounded-md"
                value={formData.complexity_score}
                onChange={(e) => setFormData({ ...formData, complexity_score: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Timeframe (1-5)
                <span className="block text-xs text-muted-foreground">5 = &lt; 1 week</span>
              </label>
              <input
                type="number"
                min="1"
                max="5"
                required
                className="w-full px-3 py-2 border rounded-md"
                value={formData.timeframe_score}
                onChange={(e) => setFormData({ ...formData, timeframe_score: Number(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Owner</label>
            <input
              type="text"
              className="w-full px-3 py-2 border rounded-md"
              value={formData.owner}
              onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              className="w-full px-3 py-2 border rounded-md"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as Initiative['status'] })}
            >
              <option value="active_pool">Active Pool</option>
              <option value="in_progress">In Progress</option>
              <option value="blocked">Blocked</option>
              <option value="complete">Complete</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Start Date (CST)</label>
              <CSTDatePicker
                value={formData.start_date}
                onChange={(date) => setFormData({ ...formData, start_date: date })}
                maxDate={formData.target_date || undefined}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Target Date (CST)</label>
              <CSTDatePicker
                value={formData.target_date}
                onChange={(date) => setFormData({ ...formData, target_date: date })}
                minDate={formData.start_date || undefined}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Progress</label>
            <ProgressSlider
              value={formData.progress_percentage}
              onChange={(value) => setFormData({ ...formData, progress_percentage: value })}
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving...' : editingInitiative ? 'Update' : 'Add'} Initiative
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
