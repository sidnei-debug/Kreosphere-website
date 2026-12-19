import * as authSchema from '../auth-schema'
import { betterAuth } from 'better-auth'
import { admin, openAPI } from 'better-auth/plugins'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from './db'

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:5050',
  trustedOrigins: [process.env.DASHBOARD_URL || 'http://localhost:5173'],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    sendResetPassword: async ({ user, url }) => {
      const { sendStaffPasswordReset } = await import('./email')
      await sendStaffPasswordReset(user.email, url)
    },
  },
  // Generate the core and admin route documentation for Swagger UI.
  plugins: [admin(), openAPI({ disableDefaultReference: true })],
})
