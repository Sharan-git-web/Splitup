'use client'

import { useRef } from 'react'

interface ReceiptUploadProps {
  receiptFile: File | null
  onChange: (file: File | null) => void
}

export default function ReceiptUpload({ receiptFile, onChange }: ReceiptUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5">Receipt (optional)</label>
      <div
        onClick={() => fileRef.current?.click()}
        className="w-full border border-dashed border-white/10 rounded-xl p-4 text-center hover:bg-white/[0.02] transition cursor-pointer"
      >
        {receiptFile ? (
          <div className="flex items-center justify-center gap-2">
            <i className="fa-solid fa-file-check text-emerald-400"></i>
            <span className="text-sm text-emerald-400">{receiptFile.name}</span>
            <button 
              type="button" 
              onClick={e => { e.stopPropagation(); onChange(null) }} 
              className="text-slate-400 hover:text-rose-400 ml-2"
            >
              <i className="fa-solid fa-xmark text-xs"></i>
            </button>
          </div>
        ) : (
          <>
            <i className="fa-solid fa-cloud-arrow-up text-slate-400 mb-1.5 text-lg"></i>
            <p className="text-xs text-slate-400">Click to upload image or PDF</p>
          </>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={e => onChange(e.target.files?.[0] ?? null)}
      />
    </div>
  )
}
