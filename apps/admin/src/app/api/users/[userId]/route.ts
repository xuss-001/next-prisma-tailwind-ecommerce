import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      if (!params.userId) {
         return new NextResponse('User id is required', { status: 400 })
      }

      const user = await prisma.user.findUniqueOrThrow({
         where: {
            id: params.userId,
         },
         include: {
            addresses: true,
            payments: true,
            orders: {
               include: {
                  orderItems: {
                     include: {
                        product: true,
                     },
                  },
               },
            },
         },
      })

      return NextResponse.json(user)
   } catch (error) {
      console.error('[USER_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      if (!params.userId) {
         return new NextResponse('User Id is required', { status: 400 })
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const data = body.data || body

      const { name, email, phone, isBanned } = data

      const user = await prisma.user.update({
         where: {
            id: params.userId,
         },
         data: {
            name,
            email,
            phone,
            isBanned,
         },
      })

      return NextResponse.json(user)
   } catch (error) {
      console.error('[USER_PATCH]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function DELETE(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const user = await prisma.user.delete({
         where: {
            id: params.userId,
         },
      })

      return NextResponse.json(user)
   } catch (error) {
      console.error('[USER_DELETE]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
