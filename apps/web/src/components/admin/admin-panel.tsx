'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, BarChart3, BookOpen, KeyRound, LayoutDashboard, LogOut, MessageSquare, PenLine, ShoppingBag, Tags, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminAccess, type AdminSection } from '@/lib/admin-access'
import { api, ApiError } from '@/lib/api-client'
import type { StaffUser } from '@/lib/staff-session'
import { AdminDirectory } from './admin-directory'
import { AdminOverview } from './admin-overview'
import { AdminLicenses, AdminUsers } from './admin-people'
import { AdminReports } from './admin-reports'
import { AdminBooks } from './admin-books'
import { AdminOrders, AdminReviews } from './admin-activity'
import styles from './admin.module.css'

const navigation = {
  'visao-geral': { name: 'Visão geral', icon: LayoutDashboard },
  livros: { name: 'Livros', icon: BookOpen },
  autores: { name: 'Autores', icon: PenLine },
  categorias: { name: 'Categorias', icon: Tags },
  pedidos: { name: 'Pedidos', icon: ShoppingBag },
  licencas: { name: 'Licenças', icon: KeyRound },
  usuarios: { name: 'Usuários', icon: Users },
  avaliacoes: { name: 'Avaliações', icon: MessageSquare },
  relatorios: { name: 'Relatórios', icon: BarChart3 },
} satisfies Record<AdminSection, { name: string; icon: typeof BookOpen }>

const roleNames = { admin: 'Administração', editor: 'Edição', support: 'Atendimento' }

export function AdminPanel({ user }: { user: StaffUser }) {
  const sections: readonly AdminSection[] = adminAccess[user.role]
  const [section, setSection] = useState<AdminSection>(sections[0])
  const [shortcut, setShortcut] = useState(false)
  const [orderId, setOrderId] = useState<number>()
  const pageHeading = useRef<HTMLHeadingElement>(null)
  const [working, setWorking] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [failedAvatar, setFailedAvatar] = useState<string>()
  const busy = working || signingOut
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  useEffect(() => {
    // Restore session checks when the browser returns to a cached document.
    const recheck = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload()
    }
    const expired = () => window.location.replace('/entrar?voltar=%2Fadmin')
    window.addEventListener('pageshow', recheck)
    window.addEventListener('orelha:session-expired', expired)
    return () => {
      window.removeEventListener('pageshow', recheck)
      window.removeEventListener('orelha:session-expired', expired)
    }
  }, [])

  useLayoutEffect(() => {
    if (orderId !== undefined) pageHeading.current?.focus()
  }, [orderId])

  function open(next: AdminSection, filtered = false, order?: number) {
    if (busy || !sections.includes(next)) return
    setSection(next)
    setShortcut(filtered)
    setOrderId(order)
  }

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      await api('/account/logout', { method: 'POST' })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setError('Não foi possível sair da conta. Tente novamente.')
        setSigningOut(false)
        return
      }
    }
    window.location.replace('/entrar')
  }

  function content() {
    switch (section) {
      case 'visao-geral':
        return <AdminOverview openDrafts={() => open('livros', true)} openPending={() => open('pedidos', true)}
          openReviews={() => open('avaliacoes')} openOrders={() => open('pedidos')} busy={busy} setBusy={setWorking} />
      case 'livros':
        return <AdminBooks key={String(shortcut)} showDrafts={shortcut} mayBlockAccess={user.role === 'admin'} busy={busy} setBusy={setWorking} />
      case 'autores':
      case 'categorias':
        return <AdminDirectory key={section} kind={section} busy={busy} setBusy={setWorking} />
      case 'pedidos':
        return <AdminOrders key={`${shortcut}:${orderId ?? ''}`} showPending={shortcut}
          orderId={orderId} busy={busy} setBusy={setWorking} />
      case 'licencas':
        return <AdminLicenses mayGrant={user.role === 'admin'} busy={busy} setBusy={setWorking}
          onOrder={(id) => open('pedidos', false, id)} />
      case 'usuarios':
        return <AdminUsers currentUserId={user.id} busy={busy} setBusy={setWorking} />
      case 'avaliacoes':
        return <AdminReviews key={String(shortcut)} showHidden={shortcut} busy={busy} setBusy={setWorking} />
      case 'relatorios':
        return <AdminReports openHidden={() => open('avaliacoes', true)} />
    }
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <a href="/" className={styles.brand} aria-label="Orelha, voltar para a loja">
          <img src="/orelha-simbolo.svg" width="30" height="29" alt="" />
          <span>Orelha</span>
        </a>
        <nav className={styles.navigation} aria-label="Administração">
          {sections.map((tab) => {
            const { icon: Icon, name } = navigation[tab]
            return <button type="button" key={tab} disabled={busy} aria-current={section === tab ? 'page' : undefined} onClick={() => open(tab)}>
              <Icon size={17} aria-hidden />{name}
            </button>
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.identity}>
            <span aria-hidden="true">
              {user.avatarUrl && failedAvatar !== user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  width={35}
                  height={35}
                  alt=""
                  ref={(image) => {
                    // The request may have failed before React attached the error handler.
                    if (image?.complete && !image.naturalWidth) setFailedAvatar(user.avatarUrl)
                  }}
                  onError={() => setFailedAvatar(user.avatarUrl)}
                />
              ) : initials}
            </span>
            <div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={signOut} disabled={busy}>
            <LogOut size={16} aria-hidden />{signingOut ? 'Saindo…' : 'Sair'}
          </Button>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
      </aside>
      <main id="main" className={styles.main}>
        <div className={styles.toolbar}>
          <span className="text-sm text-muted-foreground">Administração da loja</span>
          <a className={styles.textAction} href="/">Ver loja <ArrowUpRight size={15} aria-hidden /></a>
        </div>
        {section !== 'visao-geral' && <div className={styles.pageHeading}>
          <h1 ref={pageHeading} tabIndex={-1}>{navigation[section].name}</h1>
        </div>}
        {content()}
      </main>
    </div>
  )
}
