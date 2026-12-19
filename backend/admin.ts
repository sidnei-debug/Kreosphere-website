import { auth } from './lib/auth'

const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD
const name = process.env.ADMIN_NAME

if (!email) throw new Error('Email Cannot be read')
if (!password) throw new Error('Password cannot be read')
if (!name) throw new Error('name cannot be read')

const data = await auth.api.createUser({
  body: {
    name: name,
    email: email,
    password: password,
    role: 'admin',
  },
})

console.log('Admin provisioned:', data.user.id)
