import { verifyJWT } from '@/lib/jwt'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
   const token = req.cookies.get('token')?.value

   if (!token) {
      return NextResponse.json(
         { authenticated: false, userId: null },
         { status: 200 }
      )
   }

   try {
      const payload = await verifyJWT<{ sub: string }>(token)

      if (!payload?.sub) {
         return NextResponse.json(
            { authenticated: false, userId: null },
            { status: 200 }
         )
      }

      return NextResponse.json(
         { authenticated: true, userId: payload.sub },
         { status: 200 }
      )
   } catch (error) {
      return NextResponse.json(
         { authenticated: false, userId: null },
         { status: 200 }
      )
   }
}
