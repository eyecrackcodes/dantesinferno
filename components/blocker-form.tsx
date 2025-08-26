'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import type { Blocker } from '@/lib/supabase'

interface BlockerFormProps {
  initiativeId: string
  onSuccess?: () => void
}

export function BlockerForm({ initiativeId, onSuccess }: BlockerFormProps) {
  const [formData, setFormData] = useState({
    description: '',
    blocker_type: 'dependency' as Blocker['blocker_type'],
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // First, insert the blocker
      const { error: blockerError } = await supabase
        .from('blockers')
        .insert({
          ...formData,
          initiative_id: initiativeId,
          status: 'active' // Explicitly set status
        })

      if (blockerError) throw blockerError

      // Then update the initiative to reflect it has blockers
      const { error: initiativeError } = await supabase
        .from('initiatives')
        .update({ 
          has_blockers: true,
          status: 'blocked' // Set status to blocked when adding blockers
        })
        .eq('id', initiativeId)

      if (initiativeError) throw initiativeError

      // Reset form
      setFormData({
        description: '',
        blocker_type: 'dependency',
      })

      onSuccess?.()
    } catch (error) {
      console.error('Error adding blocker:', error)
      alert('Failed to add blocker')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg">
      <h4 className="font-medium">Add Blocker</h4>
      
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <input
          type="text"
          required
          className="w-full px-3 py-2 border rounded-md text-sm"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="What's blocking this initiative?"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Type</label>
        <select
          className="w-full px-3 py-2 border rounded-md text-sm"
          value={formData.blocker_type}
          onChange={(e) => setFormData({ ...formData, blocker_type: e.target.value as Blocker['blocker_type'] })}
        >
          <option value="resource">Resource</option>
          <option value="technical">Technical</option>
          <option value="legal">Legal</option>
          <option value="budget">Budget</option>
          <option value="dependency">Dependency</option>
        </select>
      </div>

      <Button type="submit" disabled={loading} size="sm" className="w-full">
        {loading ? 'Adding...' : 'Add Blocker'}
      </Button>
    </form>
  )
}
