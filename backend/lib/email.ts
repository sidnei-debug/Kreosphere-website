import { Resend } from 'resend'
import { requireEnv } from '../utils/requireEnv'
import type { InquiryNotifications } from '../dto/inquiry-notifications'

const resend = new Resend(requireEnv('RESEND_API_KEY'))
const sender = requireEnv('RESEND_FROM_EMAIL')
const dashboard = new URL(requireEnv('DASHBOARD_URL'))

export async function sendEmailNotification(
  notification: InquiryNotifications,
) {
  const link = new URL('/admin/inquiries/' + notification.inquiryId, dashboard)
  const { data, error } = await resend.emails.send(
    {
      from: sender,
      to: notification.recipient,
      subject: 'New project inquiry',
      text: `Open this inquiry in the Kreosphere dashboard: ${link.href}`,
    },
    { idempotencyKey: notification.id },
  )

  if (error) throw new Error(error.message)
  return data.id
}

export async function sendStaffPasswordReset(recipient: string, url: string) {
  const { error } = await resend.emails.send({
    from: sender,
    to: recipient,
    subject: 'Reset your Kreosphere password',
    text: `Use this link to reset your staff password: ${url}`,
  })
  if (error) throw new Error(error.message)
}
