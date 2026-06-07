import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Group } from '@/lib/types'
import Link from 'next/link'
import GroupsClient from './GroupsClient'

export const metadata = { title: 'Groups — SplitFlow' }

export default async function GroupsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: groups } = await supabase
    .from('groups')
    .select('*, members:group_members(*, profile:profiles(*))')
    .order('updated_at', { ascending: false })

  return <GroupsClient groups={(groups as Group[]) ?? []} />
}
