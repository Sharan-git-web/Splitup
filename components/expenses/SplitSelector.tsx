'use client'

import { SplitType } from '@/lib/types'

export interface SplitRow {
  userId: string
  name: string
  amount: string
  percentage: string
  shares: string
}

interface SplitSelectorProps {
  amount: string
  splitType: SplitType
  setSplitType: (type: SplitType) => void
  splitRows: SplitRow[]
  setSplitRows: (rows: SplitRow[]) => void
  effectiveSplits: SplitRow[]
}

export default function SplitSelector({
  amount,
  splitType,
  setSplitType,
  splitRows,
  setSplitRows,
  effectiveSplits
}: SplitSelectorProps) {
  return (
    <>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">Split type</label>
        <div className="grid grid-cols-4 gap-2">
          {(['equal', 'custom', 'percentage', 'shares'] as SplitType[]).map(t => (
            <button key={t} type="button" onClick={() => setSplitType(t)}
              className={`py-2 rounded-xl text-xs font-medium capitalize transition ${splitType === t ? 'bg-indigo-600/80 text-white border border-indigo-500/50' : 'glass-card text-slate-400 hover:bg-white/5'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {splitRows.length > 0 && (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-400">Split details</label>
          <div className="glass-panel rounded-2xl p-3 space-y-2">
            {effectiveSplits.map((row, i) => (
              <div key={row.userId} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/20 flex items-center justify-center text-[10px] font-bold text-indigo-300">
                  {row.name[0]?.toUpperCase()}
                </div>
                <span className="text-sm text-slate-300 flex-1 truncate">{row.name}</span>
                
                {splitType === 'equal' && (
                  <span className="text-sm font-medium text-emerald-400">${row.amount || '0.00'}</span>
                )}
                
                {splitType === 'custom' && (
                  <div className="relative w-28">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">$</span>
                    <input
                      type="number" step="0.01" min="0"
                      value={splitRows[i].amount}
                      onChange={e => { const nr = [...splitRows]; nr[i].amount = e.target.value; setSplitRows(nr) }}
                      className="w-full glass-input rounded-xl pl-6 pr-3 py-1.5 text-xs font-medium"
                    />
                  </div>
                )}
                
                {splitType === 'percentage' && (
                  <div className="flex items-center gap-2">
                    <div className="relative w-20">
                      <input
                        type="number" step="1" min="0" max="100"
                        value={splitRows[i].percentage}
                        onChange={e => { const nr = [...splitRows]; nr[i].percentage = e.target.value; setSplitRows(nr) }}
                        className="w-full glass-input rounded-xl pl-3 pr-6 py-1.5 text-xs font-medium"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">%</span>
                    </div>
                    <span className="text-xs text-emerald-400 w-16 text-right">${row.amount}</span>
                  </div>
                )}
                
                {splitType === 'shares' && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number" step="1" min="1"
                      value={splitRows[i].shares}
                      onChange={e => { const nr = [...splitRows]; nr[i].shares = e.target.value; setSplitRows(nr) }}
                      className="w-16 glass-input rounded-xl px-3 py-1.5 text-xs font-medium"
                    />
                    <span className="text-xs text-slate-400">shares</span>
                    <span className="text-xs text-emerald-400 w-16 text-right">${row.amount}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          {amount && (
            <p className="text-xs text-slate-500 text-right">
              Total split: ${effectiveSplits.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0).toFixed(2)} / ${parseFloat(amount).toFixed(2)}
            </p>
          )}
        </div>
      )}
    </>
  )
}
