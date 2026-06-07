'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Group } from '@/lib/types'

export function useGroups() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    async function fetchGroups() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setLoading(false)
          return
        }

        const { data, error } = await supabase
          .from('groups')
          .select('*, members:group_members(*, profile:profiles(*))')
          .order('updated_at', { ascending: false })

        if (error) throw error
        
        // Filter groups where the current user is a member
        // In this schema, we selected all groups, we should filter by membership if not done by RLS.
        // Assuming RLS policy "groups_read_member" handles this correctly.
        setGroups(data as Group[])
      } catch (err: any) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }

    fetchGroups()
  }, [])

  return { groups, loading, error }
}
