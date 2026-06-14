import { verifyJWT } from '@/lib/jwt'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
   try {
      const token = req.cookies.get('token')?.value

      if (!token) {
         return NextResponse.json(
            { authenticated: false, userId: null },
            { status: 200 }
         )
      }

      const { sub } = await verifyJWT<{ sub: string }>(token)

      return NextResponse.json(
         { authenticated: true, userId: sub },
         { status: 200 }
      )
   } catch (error) {
      return NextResponse.json(
         { authenticated: false, userId: null },
         { status: 200 }
      )
   }
}
