export type StaffRole = 'admin' | 'editor'
export type SignInRequest = {
  email: string
  password: string
  rememberMe?: boolean
}
export type RequestPasswordResetRequest = { email: string; redirectTo: string }
export type ResetPasswordRequest = { token: string; newPassword: string }
export type ListStaffQuery = { limit?: number; offset?: number }
export type CreateStaffRequest = {
  name: string
  email: string
  password: string
  role: StaffRole
}
export type SetStaffRoleRequest = { userId: string; role: StaffRole }
