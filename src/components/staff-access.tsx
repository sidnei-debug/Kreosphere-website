import { createContext, useContext } from 'react'
export type StaffUser = { id: string; name: string; role: string }
export const StaffContext = createContext<StaffUser | null>(null)
export function useStaff() {
  return useContext(StaffContext)
}
export function AdminOnly({ children }: { children: React.ReactNode }) {
  return useStaff()?.role === 'admin' ? (
    children
  ) : (
    <p role="alert">Administrator access required.</p>
  )
}
