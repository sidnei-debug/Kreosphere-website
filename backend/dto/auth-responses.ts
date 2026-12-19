import type { auth } from '../lib/auth'

// The library owns these payloads. Dates become ISO strings over HTTP.
type JsonDates<T> = T extends Date
  ? string
  : T extends object
    ? { [K in keyof T]: JsonDates<T[K]> }
    : T
export type SignInResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.signInEmail>>
>
export type GetSessionResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.getSession>>
>
export type SignOutResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.signOut>>
>
export type RequestPasswordResetResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.requestPasswordReset>>
>
export type ResetPasswordResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.resetPassword>>
>
export type ListStaffResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.listUsers>>
>
export type CreateStaffResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.createUser>>
>
export type SetStaffRoleResponse = JsonDates<
  Awaited<ReturnType<typeof auth.api.setRole>>
>
