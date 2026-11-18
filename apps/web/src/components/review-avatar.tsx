'use client'
import { useState } from 'react'
export function ReviewAvatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false)
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toLocaleUpperCase('pt-BR') || '?'
  return (
    <span className="suggestion-person" aria-hidden="true">
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : initials}
    </span>
  )
}
