import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import FriendsClient from './FriendsClient'

export const metadata = { title: 'Friends — SplitFlow' }

export default async function FriendsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: myProfile } = await supabase.from('profiles').select('*').eq('id', user.id).single()

  const { data: friendships } = await supabase
    .from('friendships')
    .select('*, friend:profiles!friendships_friend_id_fkey(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // Also get reverse friendships (where they added me)
  const { data: reverseFriendships } = await supabase
    .from('friendships')
    .select('*, friend:profiles!friendships_user_id_fkey(*)')
    .eq('friend_id', user.id)
    .eq('status', 'pending')

  // Load expenses for balance calculation
  const { data: expenses } = await supabase
    .from('expenses')
    .select('*, splits:expense_splits(*)')
    .is('group_id', null)

  return (
    <FriendsClient
      friendships={friendships ?? []}
      pendingRequests={reverseFriendships ?? []}
      currentUserId={user.id}
      expenses={expenses ?? []}
    />
  )
}
