export type SplitType = 'equal' | 'custom' | 'percentage' | 'shares'
export type FriendshipStatus = 'pending' | 'accepted' | 'blocked'
export type GroupCategory = 'trip' | 'home' | 'food' | 'other'
export type GroupRole = 'admin' | 'member'

export interface Profile {
  id: string
  full_name: string
  email: string | null
  avatar_url: string | null
  user_code: string
  currency: string
  created_at: string
  updated_at: string
}

export interface Friendship {
  id: string
  user_id: string
  friend_id: string
  status: FriendshipStatus
  created_at: string
  friend?: Profile
}

export interface Group {
  id: string
  name: string
  description: string | null
  category: GroupCategory
  avatar_url: string | null
  created_by: string
  created_at: string
  updated_at: string
  member_count?: number
  members?: GroupMember[]
}

export interface GroupMember {
  id: string
  group_id: string
  user_id: string
  role: GroupRole
  joined_at: string
  profile?: Profile
}

export interface Expense {
  id: string
  group_id: string | null
  description: string
  amount: number
  currency: string
  paid_by: string
  split_type: SplitType
  receipt_url: string | null
  expense_date: string
  notes: string | null
  created_by: string
  created_at: string
  updated_at: string
  payer?: Profile
  splits?: ExpenseSplit[]
}

export interface ExpenseSplit {
  id: string
  expense_id: string
  user_id: string
  amount: number
  percentage: number | null
  shares: number | null
  settled: boolean
  settled_at: string | null
  created_at: string
  profile?: Profile
}

export interface Settlement {
  id: string
  from_user: string
  to_user: string
  amount: number
  currency: string
  group_id: string | null
  notes: string | null
  settled_at: string
  created_at: string
  from_profile?: Profile
  to_profile?: Profile
}

export interface Balance {
  userId: string
  profile: Profile
  amount: number // positive = they owe you, negative = you owe them
}

export interface GroupBalance {
  groupId: string
  groupName: string
  myShare: number
  totalAmount: number
  balances: Balance[]
}
