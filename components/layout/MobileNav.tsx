'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import AddExpenseModal from '@/components/expenses/AddExpenseModal'

export default function MobileNav() {
  const pathname = usePathname()

  return (
    <div className="md:hidden fixed bottom-6 left-4 right-4 z-40">
      <div className="glass-panel rounded-2xl p-2 flex items-center justify-around shadow-2xl backdrop-blur-xl">
        <Link 
          href="/dashboard" 
          className={`flex flex-col items-center gap-1 p-2 ${pathname === '/dashboard' ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-chart-pie text-lg"></i>
          <span className="text-[10px] font-medium">Home</span>
        </Link>
        <Link 
          href="/groups" 
          className={`flex flex-col items-center gap-1 p-2 ${pathname.startsWith('/groups') ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-folder text-lg"></i>
          <span className="text-[10px] font-medium">Groups</span>
        </Link>
        
        {/* We'll use a global state or dispatch for Add Expense later, but for now we can have it trigger a modal event or Link */}
        <button 
          onClick={() => {
            const ev = new CustomEvent('open-add-expense')
            window.dispatchEvent(ev)
          }}
          className="w-12 h-12 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 transform -translate-y-4 border border-indigo-400/20"
        >
          <i className="fa-solid fa-plus text-xl"></i>
        </button>

        <Link 
          href="/friends" 
          className={`flex flex-col items-center gap-1 p-2 ${pathname.startsWith('/friends') ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-user-group text-lg"></i>
          <span className="text-[10px] font-medium">Friends</span>
        </Link>
        <Link 
          href="/settings" 
          className={`flex flex-col items-center gap-1 p-2 ${pathname.startsWith('/settings') ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-gear text-lg"></i>
          <span className="text-[10px] font-medium">Setup</span>
        </Link>
      </div>
    </div>
  )
}
