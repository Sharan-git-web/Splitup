import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'SplitFlow — Premium Expense Sharing',
  description: 'Split expenses effortlessly with friends and groups. Real-time balance tracking, smart settlements, and beautiful design.',
  keywords: ['expense splitting', 'split bills', 'group expenses', 'splitwise alternative'],
  openGraph: {
    title: 'SplitFlow — Premium Expense Sharing',
    description: 'Split expenses effortlessly with friends and groups.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        />
      </head>
      <body className="h-full antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'rgba(19, 27, 46, 0.95)',
              color: '#e2e8f0',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(12px)',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#10B981', secondary: '#0F172A' },
            },
            error: {
              iconTheme: { primary: '#F43F5E', secondary: '#0F172A' },
            },
          }}
        />
      </body>
    </html>
  )
}
