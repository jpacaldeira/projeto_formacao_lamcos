'use client'

import { useState } from 'react'
import { UserRound } from 'lucide-react'

export function ReviewAvatar({ src, name }: { src?: string; name?: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  const initials =
    (name ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toLocaleUpperCase('pt-BR')
  return (
    <span className="suggestion-person review-avatar" aria-hidden="true">
      {src && failedSrc !== src ? (
        <img src={src} alt="" width={40} height={40} loading="lazy" onError={() => setFailedSrc(src)} />
      ) : initials || <UserRound size={19} />}
    </span>
  )
}
