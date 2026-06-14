import { verifyJWT } from '@/lib/jwt'
import { AuthProvider } from '@/providers/auth-provider'
import { ModalProvider } from '@/providers/modal-provider'
import { ThemeProvider } from '@/providers/theme-provider'
import { ToastProvider } from '@/providers/toast-provider'
import { cookies } from 'next/headers'
import { Inter } from 'next/font/google'

import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
   title: 'Store',
   description: 'E-Commerce Store',
   keywords: ['E-Commerce', 'Store', 'Shop'],
   authors: [{ name: 'Sesto', url: 'https://github.com/sesto-dev' }],
   creator: 'Sesto',
   publisher: 'Sesto',
}

async function getInitialAuthState(): Promise<{
   authenticated: boolean
   userId: string | null
}> {
   try {
      const cookieStore = cookies()
      const token = cookieStore.get('token')?.value

      if (!token) return { authenticated: false, userId: null }

      const payload = await verifyJWT<{ sub: string }>(token)

      if (!payload?.sub) return { authenticated: false, userId: null }

      return { authenticated: true, userId: payload.sub }
   } catch {
      return { authenticated: false, userId: null }
   }
}

export default async function RootLayout({
   children,
}: {
   children: React.ReactNode
}) {
   const { authenticated: initialAuthenticated, userId: initialUserId } =
      await getInitialAuthState()

   return (
      <html lang="en">
         <body className={inter.className}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
               <AuthProvider
                  initialAuthenticated={initialAuthenticated}
                  initialUserId={initialUserId}
               >
                  <ToastProvider />
                  <ModalProvider />
                  {children}
               </AuthProvider>
            </ThemeProvider>
         </body>
      </html>
   )
}
