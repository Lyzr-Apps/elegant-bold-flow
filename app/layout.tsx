import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Article Summarizer',
  description: 'Quickly summarize blog articles and extract key insights',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
