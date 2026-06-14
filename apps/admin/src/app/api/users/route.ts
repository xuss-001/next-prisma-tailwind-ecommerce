import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const createUserSchema = z.object({
   name: z.string().min(1).optional(),
   email: z.string().email().optional().nullable(),
   phone: z.string().min(1).optional().nullable(),
   isBanned: z.boolean().optional(),
})

const updateUserSchema = createUserSchema.partial()

const paginationSchema = z.object({
   page: z.coerce.number().int().min(1).optional(),
   limit: z.coerce.number().int().min(1).max(100).optional(),
})

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const { searchParams } = new URL(req.url)
      const { page, limit } = paginationSchema.parse({
         page: searchParams.get('page'),
         limit: searchParams.get('limit'),
      })

      const include = {
         addresses: true,
         payments: true,
         orders: {
            take: 5,
            orderBy: { createdAt: 'desc' as const },
         },
      }

      let users
      let total

      if (page && limit) {
         const skip = (page - 1) * limit

         ;[users, total] = await Promise.all([
            prisma.user.findMany({
               skip,
               take: limit,
               include,
               orderBy: {
                  createdAt: 'desc',
               },
            }),
            prisma.user.count(),
         ])

         return NextResponse.json({
            data: users,
            pagination: {
               page,
               limit,
               total,
               totalPages: Math.ceil(total / limit),
            },
         })
      } else {
         users = await prisma.user.findMany({
            include,
            orderBy: {
               createdAt: 'desc',
            },
         })

         return NextResponse.json(users)
      }
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[USERS_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = createUserSchema.parse(input)

      const user = await prisma.user.create({
         data: {
            name: data.name || null,
            email: data.email || null,
            phone: data.phone || null,
            isBanned: data.isBanned || false,
         },
      })

      return NextResponse.json(user)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[USER_POST]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
