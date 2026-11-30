import { drizzle } from 'drizzle-orm/node-postgres'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('connection string is undefined')

export const db = drizzle(connectionString)
export type Database = typeof db
