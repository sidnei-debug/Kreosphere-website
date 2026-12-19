import { useEffect, useState } from 'react'

export async function api<T>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const response = await fetch('/api/' + path, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers:
      body === undefined || body instanceof FormData
        ? undefined
        : { 'Content-Type': 'application/json' },
    body:
      body instanceof FormData
        ? body
        : body === undefined
          ? undefined
          : JSON.stringify(body),
  })
  if (response.status === 204) return undefined as T
  const data = await response.json()
  if (!response.ok) {
    if (
      response.status === 401 &&
      location.pathname.startsWith('/admin') &&
      location.pathname !== '/admin/login'
    )
      location.assign('/admin/login')
    throw new Error(
      Object.values(data.error?.fields ?? {}).join(' · ') ||
        data.error?.message ||
        data.message ||
        'Request failed. Please try again.',
    )
  }
  return data as T
}

export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{
    path: string
    data?: T
    error?: string
  }>()
  useEffect(() => {
    if (!path) return
    let current = true
    api<T>(path)
      .then((data) => {
        if (current) setResult({ path, data })
      })
      .catch((error) => {
        if (current) setResult({ path, error: error.message })
      })
    return () => {
      current = false
    }
  }, [path, version])
  return {
    data: result?.path === path ? result?.data : undefined,
    error: result?.path === path ? result?.error : undefined,
    reload: () => setVersion((v) => v + 1),
  }
}

export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}
