import { Resend } from 'resend'
import { requireEnv } from '../utils/requireEnv'

const resend = new Resend(requireEnv('RESEND_API_KEY'))

const emailAddressTo = requireEnv('INQUIRY_NOTIFICATION_EMAIL')

async function sendEmail() {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: emailAddressTo,
      subject: 'My first email with Resend',
      html: '<strong>Hello Davies, this is your resend email</strong>',
    })

    if (error) {
      console.error('This is the error: ', error)
    }
    console.log('Email sent successfully', { data })
  } catch (e) {
    console.error(e)
  }
}

sendEmail()
