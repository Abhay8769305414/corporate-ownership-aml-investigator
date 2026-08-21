import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Corporate Ownership & AML Investigator',
  description: 'Interactive graph-based visual intelligence dashboard for corporate network audit, ultimate beneficial owner (UBO) resolution, circular holding identification, and PEP connection tracing.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <body className="bg-background text-slate-50 min-h-full flex flex-col antialiased">
        {children}
      </body>
    </html>
  )
}
