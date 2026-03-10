import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import NavBar from '@/components/NavBar'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'FluentAI — English Fluency Coach',
  description: 'Practice English with an AI coach. Get instant corrections and track your progress.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${geist.className} bg-[#0d0d14] text-white antialiased`}>
        <NavBar />
        <main className="pt-14 min-h-screen">{children}</main>
      </body>
    </html>
  )
}
