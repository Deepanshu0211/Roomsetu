import { z } from 'zod'
import { indianStates } from '@shared/india/locations'
import { answersSchema, roomInputSchema } from './server'

export const roommateSearchSchema = z.object({
  state: z.enum(indianStates), city: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(100),
  minRent: z.number().int().min(0), maxRent: z.number().int().min(1).max(1000000),
  date: roomInputSchema.shape.availableFrom,
  gender: z.enum(['woman', 'man', 'non_binary', 'other']),
  preference: z.enum(['any', 'women', 'men', 'non_binary']), answers: answersSchema,
}).refine(v => v.minRent <= v.maxRent, { message: 'Check your budget range.' })
export const roommateProfileSchema = z.object({
  name: z.string().trim().min(2).max(50), age: z.number().int().min(18).max(100),
  bio: z.string().trim().min(10).max(500),
}).and(roommateSearchSchema)
