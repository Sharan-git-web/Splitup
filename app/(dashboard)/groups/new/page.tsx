'use client'

import { useRouter } from 'next/navigation'
import CreateGroupModal from '@/components/groups/CreateGroupModal'

export default function NewGroupPage() {
  const router = useRouter()

  const handleClose = () => {
    router.back()
  }

  const handleSuccess = () => {
    // The modal already pushes to the new group page, so we don't need to do anything here.
  }

  return (
    <div className="min-h-screen pt-20">
      <CreateGroupModal onClose={handleClose} onSuccess={handleSuccess} />
    </div>
  )
}
