import { Analytics } from '@vercel/analytics/next'
import { IBM_Plex_Mono, Inter } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { AppProviders } from '@/components/providers/app-providers'
import { AppShell } from '@/components/layout/AppShell'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
})

export const metadata: Metadata = {
  title: 'ChainGuard | Ethereum Phishing Account Detection',
  description:
    'Intelligence-driven Ethereum wallet risk analysis using transaction graph features and machine learning. DSCE Department of CSE, Academic Year 2026–2027.',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#080D18',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark bg-[#080D18]">
      <body
        className={`${inter.variable} ${ibmPlexMono.variable} min-h-screen bg-[#080D18] font-sans text-[#F3F6FC] antialiased`}
      >
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}