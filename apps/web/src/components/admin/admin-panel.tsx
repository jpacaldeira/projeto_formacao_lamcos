'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, BarChart3, BookOpen, LayoutDashboard, LogOut, MessageSquare, PenLine, ShoppingBag, Tags, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminAccess, type AdminSection } from '@/lib/admin-access'
import { api, ApiError } from '@/lib/api-client'
import type { StaffUser } from '@/lib/staff-session'
import { AdminDirectory } from './admin-directory'
import { AdminOverview } from './admin-overview'
import { AdminReports, AdminUsers } from './admin-records'
import { AdminBooks } from './admin-books'
import { AdminOrders, AdminReviews } from './admin-activity'
import styles from './admin.module.css'

const navigation = {
  'visao-geral': { name: 'Visão geral', icon: LayoutDashboard },
  livros: { name: 'Livros', icon: BookOpen },
  autores: { name: 'Autores', icon: PenLine },
  categorias: { name: 'Categorias', icon: Tags },
  pedidos: { name: 'Pedidos', icon: ShoppingBag },
  usuarios: { name: 'Usuários', icon: Users },
  avaliacoes: { name: 'Avaliações', icon: MessageSquare },
  relatorios: { name: 'Relatórios', icon: BarChart3 },
} satisfies Record<AdminSection, { name: string; icon: typeof BookOpen }>

const roleNames = { admin: 'Administração', editor: 'Edição', support: 'Atendimento' }

export function AdminPanel({ user }: { user: StaffUser }) {
  const sections: readonly AdminSection[] = adminAccess[user.role]
  const [section, setSection] = useState<AdminSection>(sections[0])
  const [shortcut, setShortcut] = useState(false)
  const [working, setWorking] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const demo = section === 'usuarios' || section === 'relatorios'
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

  function open(next: AdminSection, filtered = false) {
    if (busy || !sections.includes(next)) return
    setSection(next)
    setShortcut(filtered)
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
          openReviews={() => open('avaliacoes')} recentOrders={<AdminOrders recent={() => open('pedidos')} />} />
      case 'livros':
        return <AdminBooks key={String(shortcut)} showDrafts={shortcut} busy={busy} setBusy={setWorking} />
      case 'autores':
      case 'categorias':
        return <AdminDirectory key={section} kind={section} busy={busy} setBusy={setWorking} />
      case 'pedidos':
        return <AdminOrders key={String(shortcut)} showPending={shortcut} />
      case 'usuarios':
        return <AdminUsers />
      case 'avaliacoes':
        return <AdminReviews busy={busy} setBusy={setWorking} />
      case 'relatorios':
        return <AdminReports />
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
            <span aria-hidden>{initials}</span>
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
          <span className="text-sm text-muted-foreground">{demo ? 'Modo demonstração' : 'Administração da loja'}</span>
          <a className={styles.textAction} href="/">Ver loja <ArrowUpRight size={15} aria-hidden /></a>
        </div>
        {section !== 'visao-geral' && <div className={styles.pageHeading}><h1>{navigation[section].name}</h1></div>}
        {content()}
        {demo && <p className={styles.note}>Dados fictícios para demonstração.</p>}
      </main>
    </div>
  )
}
