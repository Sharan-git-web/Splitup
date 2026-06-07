import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { payeeId, amount, groupId } = await req.json()

    if (!payeeId || !amount) {
      return NextResponse.json({ error: 'Missing payeeId or amount' }, { status: 400 })
    }

    // A settlement is essentially an expense paid by the current user (the one who owes money)
    // where the split is 100% assigned to the payee. 
    // This perfectly zeroes out the exact amount owed between these two parties.
    
    // 1. Create the Settlement Expense
    const { data: expense, error: expErr } = await supabase
      .from('expenses')
      .insert({
        description: 'Settlement Payment',
        amount: parseFloat(amount),
        paid_by: user.id, // I paid this
        group_id: groupId || null,
        split_type: 'custom',
        expense_date: new Date().toISOString().split('T')[0],
        created_by: user.id,
        is_settlement: true // Requires adding a boolean column if not already there, but can just rely on description/category for now
      })
      .select()
      .single()

    if (expErr || !expense) throw expErr

    // 2. Create the split
    // The payee "owes" this amount back in the system to balance out the debt
    const { error: splitErr } = await supabase.from('expense_splits').insert([
      {
        expense_id: expense.id,
        user_id: payeeId,
        amount: parseFloat(amount),
        settled: false // The payee now "owes" me for this settlement expense, which cancels out my original debt to them.
      }
    ])

    if (splitErr) throw splitErr

    return NextResponse.json({ success: true, expense })
  } catch (error: any) {
    console.error('Settlement error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
