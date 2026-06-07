'use client'

import { useRouter } from 'next/navigation'
import AddExpenseModal from '@/components/expenses/AddExpenseModal'

export default function NewExpensePage() {
  const router = useRouter()

  const handleClose = () => {
    router.back()
  }

  const handleSuccess = () => {
    router.refresh()
    router.back()
  }

  return (
    <div className="min-h-screen pt-20">
      <AddExpenseModal onClose={handleClose} onSuccess={handleSuccess} />
    </div>
  )
}
