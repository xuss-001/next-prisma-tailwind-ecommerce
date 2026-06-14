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

export default async function RootLayout({
   children,
}: {
   children: React.ReactNode
}) {
   const cookieStore = cookies()
   const initialAuthenticated = cookieStore.get('logged-in')?.value === 'true'

   return (
      <html lang="en">
         <body className={inter.className}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
               <AuthProvider initialAuthenticated={initialAuthenticated}>
                  <ToastProvider />
                  <ModalProvider />
                  {children}
               </AuthProvider>
            </ThemeProvider>
         </body>
      </html>
   )
}
