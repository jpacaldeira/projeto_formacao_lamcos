import { cookies } from 'next/headers'
import { isStaffRole, type StaffRole } from './admin-access'
import { assetUrl } from './api-client'
import { accessCookie, backendUrl } from './backend'

export type StaffUser = { id: number; name: string; role: StaffRole; avatarUrl: string }
type Session =
  | { status: 'staff'; user: StaffUser }
  | { status: 'signed-out' | 'forbidden' | 'unavailable' }

export async function staffSession(): Promise<Session> {
  const access = (await cookies()).get(accessCookie)?.value
  if (!access) return { status: 'signed-out' }

  try {
    const response = await fetch(backendUrl('/api/v1/account/profile'), {
      headers: { Accept: 'application/json', Authorization: `Bearer ${access}` },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    })
    if (response.status === 401) return { status: 'signed-out' }
    if (response.status === 403) return { status: 'forbidden' }
    if (!response.ok) return { status: 'unavailable' }

    const raw = await response.json()
    const profile = raw?.data ?? raw
    if (typeof profile?.role !== 'string' || !Number.isSafeInteger(profile.id)) return { status: 'unavailable' }
    if (!isStaffRole(profile.role) || profile.isActive === false) return { status: 'forbidden' }

    return {
      status: 'staff',
      user: {
        id: profile.id,
        name: profile.fullName?.trim() || profile.email,
        role: profile.role,
        avatarUrl: assetUrl(typeof profile.avatarUrl === 'string' ? profile.avatarUrl : null),
      },
    }
  } catch {
    return { status: 'unavailable' }
  }
}
