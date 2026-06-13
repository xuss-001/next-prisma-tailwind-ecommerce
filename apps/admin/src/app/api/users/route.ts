import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const users = await prisma.user.findMany({
         include: {
            addresses: true,
            payments: true,
            orders: true,
         },
         orderBy: {
            createdAt: 'desc',
         },
      })

      return NextResponse.json(users)
   } catch (error) {
      console.error('[USERS_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const data = body.data || body

      const { name, email, phone, isBanned } = data

      const user = await prisma.user.create({
         data: {
            name,
            email,
            phone,
            isBanned: isBanned || false,
         },
      })

      return NextResponse.json(user)
   } catch (error) {
      console.error('[USER_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
