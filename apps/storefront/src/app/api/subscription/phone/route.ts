import prisma from '@/lib/prisma'
import { checkUserBanned, getErrorResponse } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      if (await checkUserBanned(userId)) {
         return getErrorResponse(403, 'ACCOUNT_BANNED')
      }

      const user = await prisma.user.update({
         where: {
            id: userId,
         },
         data: {
            isPhoneSubscribed: true,
         },
      })

      return NextResponse.json({
         phone: user.phone,
         isPhoneSubscribed: user.isPhoneSubscribed,
      })
   } catch (error) {
      const message = error.message
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function DELETE(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      if (await checkUserBanned(userId)) {
         return getErrorResponse(403, 'ACCOUNT_BANNED')
      }

      const user = await prisma.user.update({
         where: {
            id: userId,
         },
         data: {
            isPhoneSubscribed: false,
         },
      })

      return NextResponse.json({
         phone: user.phone,
         isPhoneSubscribed: user.isPhoneSubscribed,
      })
   } catch (error) {
      const message = error.message
      return new NextResponse('Internal error', { status: 500 })
   }
}
