'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, useEffect, type FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
  CreditCard,
  Feather,
  Heart,
  ImagePlus,
  KeyRound,
  LockKeyhole,
  Pencil,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react'
import { listAll, api, payload, beginSession } from '@/lib/api-client'
import type { RemoteLicense, RemoteUser } from '@/lib/api-data'
import { isStaffRole } from '@/lib/admin-access'
import { books as demoBooks } from '@/lib/books'
import { money, safeReturnTo } from '@/lib/utils'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { Input } from './ui/input'
import { Button } from './ui/button'

const authCoverTitles = ['A biblioteca dos ventos', 'A cidade que dormia', 'As formas do tempo']
const authCovers = authCoverTitles.flatMap((title) =>
  demoBooks.filter((book) => book.title === title),
)

export function Auth({ signup, returnTo }: { signup: boolean; returnTo: string }) {
  const { notify, ready, refreshAccount } = useStore()
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    if (signup && data.get('password') !== data.get('confirm')) {
      setError('As senhas precisam ser iguais.')
      return
    }
    beginSession()
    setBusy(true)
    setError('')
    try {
      const response = await api(signup ? '/auth/signup' : '/auth/login', {
        method: 'POST',
        json: {
          email: String(data.get('email')).trim(),
          password: String(data.get('password')),
          ...(signup
            ? {
                fullName: String(data.get('name')).trim(),
                passwordConfirmation: String(data.get('confirm')),
              }
            : {}),
        },
      })
      const { user } = payload<{ user: RemoteUser }>(response)
      if (isStaffRole(user?.role)) {
        form.reset()
        window.location.replace('/admin')
        return
      }
      await refreshAccount(false)
      form.reset()
      notify(signup ? 'Conta criada. Bem-vindo!' : 'Você entrou na sua conta.')
      router.replace(safeReturnTo(returnTo))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="page restored-auth" id="main">
      <section className="auth-intro" aria-label="Apresentação da Orelha">
        <Link href="/" className="restored-auth-brand" aria-label="Orelha, início">
          <img src="/orelha-simbolo.svg" width="45" height="44" alt="" />
          <span>Orelha</span>
        </Link>
        <div className="restored-auth-editorial">
          <h1>Um lugar para descobrir histórias.</h1>
          <p>Encontre novos livros e continue suas histórias de onde parou.</p>
        </div>
        <div className="auth-books" aria-hidden="true">
          {authCovers.map((book) => (
            <BookCover key={book.id} book={book} />
          ))}
        </div>
      </section>
      <section className="restored-auth-access" aria-label="Acesso à conta">
        <Button asChild variant="ghost" className="restored-auth-back">
          <Link href="/">
            <ArrowLeft size={17} />
            Voltar para o catálogo
          </Link>
        </Button>
        <div className="auth-form">
          <h2>{signup ? 'Crie sua conta' : 'Bem-vindo de volta'}</h2>
          <p>
            {signup
              ? 'Reúna seus livros e encontre sua próxima leitura.'
              : 'Entre para continuar suas histórias.'}
          </p>
          <form onSubmit={submit} onInput={() => setError('')}>
            {signup && (
              <label className="field">
                Nome completo
                <Input
                  name="name"
                  autoComplete="name"
                  placeholder="Como você se chama?"
                  maxLength={100}
                  required
                />
              </label>
            )}
            <label className="field">
              E-mail
              <Input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="seuemail@exemplo.com"
                maxLength={254}
                required
              />
            </label>
            <label className="field">
              Senha
              <span className="password-field">
                <Input
                  name="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder="Use uma senha atual"
                  minLength={8}
                  maxLength={32}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={visible}
                  onClick={() => setVisible((v) => !v)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </Button>
              </span>
            </label>
            {signup && (
              <label className="field">
                Confirmar senha
                <Input
                  name="confirm"
                  type="password"
                  minLength={8}
                  maxLength={32}
                  autoComplete="new-password"
                  placeholder="Digite a senha de teste novamente"
                  required
                />
              </label>
            )}
            {error && (
              <p role="alert" className="error-message">
                {error}
              </p>
            )}
            <p className="auth-disclaimer">
              Entre com os dados da sua conta. Sua senha não é armazenada neste navegador.
            </p>
            <Button type="submit" className="restored-auth-submit" disabled={!ready || busy}>
              {busy ? 'Aguarde…' : signup ? 'Criar conta' : 'Entrar'}
              <ArrowRight size={17} />
            </Button>
          </form>
          <p className="auth-switch">
            {signup ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}{' '}
            <Link
              href={
                (signup ? '/entrar' : '/criar-conta') +
                '?voltar=' +
                encodeURIComponent(safeReturnTo(returnTo))
              }
            >
              {signup ? 'Entrar' : 'Criar conta'}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export function Protected({ children }: { children: React.ReactNode }) {
  const { state, ready } = useStore()
  if (!ready) return <main className="page skeleton" aria-label="Carregando conta" />
  if (!state.signedIn)
    return (
      <main className="page empty-state" id="main">
        <LockKeyhole size={34} />
        <h1>Entre para acessar seus livros</h1>
        <p>Entre na sua conta para acessar sua biblioteca, pedidos e configurações.</p>
        <Button asChild>
          <Link
            href={
              '/entrar?voltar=' +
              encodeURIComponent(
                typeof window === 'undefined' ? '/biblioteca' : window.location.pathname,
              )
            }
          >
            Entrar
          </Link>
        </Button>
      </main>
    )
  return <>{children}</>
}

function UserInitials({ name }: { name: string }) {
  return (
    <span>
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((v) => v[0] || '')
        .join('')
        .toLocaleUpperCase('pt-BR')}
    </span>
  )
}

export function Profile() {
  const router = useRouter()
  const { state, bookById, setState } = useStore()
  const [reviewStatus, setReviewStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [visitor] = useState(false)
  const p = state.profile
  const { owned, userId, role } = state
  useEffect(() => {
    if (userId === null || role !== 'reader' || !owned.length) {
      setReviewStatus('ready')
      return
    }
    setReviewStatus('loading')
    const controller = new AbortController()
    void listAll<RemoteLicense>('/library?includeReviews=true', controller.signal)
      .then((entries) => {
        if (controller.signal.aborted) return
        const reviews = Object.fromEntries(
          entries.flatMap(({ book, review }) =>
            review
              ? [[book.id, { id: review.id, rating: review.rating, comment: review.comment ?? '' }]]
              : [],
          ),
        )
        setState((current) =>
          controller.signal.aborted || current.userId !== userId
            ? current
            : { ...current, reviews },
        )
        setReviewStatus('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setReviewStatus('error')
      })
    return () => controller.abort()
  }, [owned, role, setState, userId])
  const read = state.owned.filter((id) => state.progress[id]?.percentage === 100).length
  const book = bookById(p.favoriteBook)
  const visible = !visitor || p.isPublic
  const reviews = Object.entries(state.reviews).filter(
    ([id]) => bookById(Number(id)) && state.owned.includes(Number(id)),
  )
  const memberSince = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
    new Date(p.createdAt + 'T12:00:00'),
  )
  return (
    <main className="restored-profile" id="main">
      <div className="restored-profile-banner" aria-hidden="true" />
      <section className="restored-profile-band" aria-label="Identidade do leitor">
        <div className="restored-profile-stage">
          <div className="restored-profile-identity">
            <span className="restored-profile-avatar">
              {!visible ? (
                <LockKeyhole size={38} aria-hidden="true" />
              ) : p.avatar ? (
                <img src={p.avatar} alt={'Foto de ' + p.name} />
              ) : (
                <UserInitials name={p.name} />
              )}
            </span>
            <div className="restored-profile-name">
              <h1>{visible ? p.name : 'Perfil privado'}</h1>
              <p>
                {visible
                  ? `Leitor · Desde ${memberSince}`
                  : 'Este leitor mantém suas informações privadas.'}
              </p>
            </div>
            <div className="restored-profile-actions">
              <Button
                variant="outline"
                aria-pressed={visitor}
                onClick={() => router.push('/leitores/' + state.userId)}
              >
                {visitor ? <ArrowLeft size={18} /> : <Eye size={18} />}
                {visitor ? 'Voltar ao meu perfil' : 'Ver como visitante'}
              </Button>
              {!visitor && (
                <Button asChild>
                  <Link href="/configuracoes">
                    <Pencil size={18} />
                    Editar perfil
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <div className="restored-profile-stats">
            <dl>
              {(!visitor || (p.isPublic && p.showRead)) && (
                <div>
                  <dd>{read}</dd>
                  <dt>
                    livros
                    <br />
                    concluídos
                  </dt>
                </div>
              )}
              {!visitor && (
                <div>
                  <dd>{state.owned.length}</dd>
                  <dt>
                    livros na
                    <br />
                    biblioteca
                  </dt>
                </div>
              )}
            </dl>
            <span className="restored-profile-view">
              <UserRound size={18} />
              {visitor ? 'Prévia de visitante' : 'Minha conta'}
            </span>
          </div>
        </div>
      </section>
      <div className="page restored-profile-content">
        {visitor && (
          <p className="restored-profile-notice" role="status">
            Esta é a prévia das informações que a visibilidade do seu perfil permite compartilhar.
          </p>
        )}
        {visible ? (
          <>
            <section aria-labelledby="profile-favorites-title">
              <div className="restored-profile-heading">
                <div>
                  <h2 id="profile-favorites-title">Histórias que ficam</h2>
                  <p>Um pouco do seu gosto pela leitura.</p>
                </div>
                {!visitor && (
                  <Link className="restored-account-text-link" href="/configuracoes#favoritos">
                    Escolher favoritos
                  </Link>
                )}
              </div>
              <div className="restored-profile-favorites">
                {(book || !visitor) && (
                  <article className="restored-profile-favorite">
                    <p className="restored-profile-favorite-label">
                      <Heart size={21} />
                      Livro favorito
                    </p>
                    {book ? (
                      <Link href={'/livros/' + book.id} className="restored-profile-favorite-body">
                        <BookCover book={book} />
                        <div>
                          <h3>{book.title}</h3>
                          <p>{book.author}</p>
                          <small>{book.category}</small>
                        </div>
                      </Link>
                    ) : (
                      <p className="restored-profile-empty">
                        Você ainda não escolheu um livro favorito.
                      </p>
                    )}
                  </article>
                )}
                {(!visitor || p.favoriteAuthor) && (
                  <article className="restored-profile-favorite">
                    <p className="restored-profile-favorite-label">
                      <Feather size={21} />
                      Autor favorito
                    </p>
                    {p.favoriteAuthor ? (
                      <Link
                        href={'/?q=' + encodeURIComponent(p.favoriteAuthor)}
                        className="restored-profile-favorite-body"
                      >
                        <span className="restored-profile-author" aria-hidden="true">
                          <UserInitials name={p.favoriteAuthor} />
                        </span>
                        <div>
                          <h3>{p.favoriteAuthor}</h3>
                          <p>Uma voz que você gosta de acompanhar.</p>
                        </div>
                      </Link>
                    ) : (
                      <p className="restored-profile-empty">
                        Você ainda não escolheu um autor favorito.
                      </p>
                    )}
                  </article>
                )}
              </div>
            </section>
            <section className="restored-profile-reviews" aria-labelledby="profile-reviews-title">
              <div className="restored-profile-heading">
                <div>
                  <h2 id="profile-reviews-title">Avaliações</h2>
                  <p>Suas impressões sobre as histórias que leu.</p>
                </div>
                {reviewStatus === 'ready' && (
                  <span>
                    {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
                  </span>
                )}
              </div>
              {reviewStatus === 'loading' ? (
                <p role="status">Carregando avaliações…</p>
              ) : reviewStatus === 'error' ? (
                <p role="alert">Não foi possível carregar suas avaliações.</p>
              ) : reviews.length ? (
                reviews.map(([id, review]) => {
                  const reviewed = bookById(Number(id))!
                  return (
                    <article className="restored-profile-review" key={id}>
                      <Link
                        href={'/livros/' + id}
                        className="restored-profile-review-cover"
                        aria-label={'Ver ' + reviewed.title}
                      >
                        <BookCover book={reviewed} miniature />
                      </Link>
                      <div className="restored-profile-review-copy">
                        <div className="restored-profile-review-title">
                          <h3>
                            <Link href={'/livros/' + id}>{reviewed.title}</Link>
                          </h3>
                          <span
                            className="restored-profile-rating"
                            aria-label={review.rating + ' de 5 estrelas'}
                          >
                            {Array.from({ length: 5 }, (_, i) => (
                              <Star
                                key={i}
                                size={16}
                                fill={i < review.rating ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        </div>
                        <p className="restored-profile-review-author">{reviewed.author}</p>
                        {review.comment ? (
                          <p className="restored-profile-review-text">{review.comment}</p>
                        ) : (
                          <p className="restored-profile-review-text">Avaliação sem comentário.</p>
                        )}
                        {!visitor && (
                          <Link href={'/biblioteca/' + id} className="restored-account-text-link">
                            Editar avaliação
                          </Link>
                        )}
                      </div>
                    </article>
                  )
                })
              ) : (
                <div className="restored-profile-empty-reviews">
                  <Star size={24} />
                  <div>
                    <h3>
                      {visitor
                        ? 'Este leitor ainda não avaliou livros.'
                        : 'Suas próximas impressões ficam aqui.'}
                    </h3>
                    <p>
                      {visitor
                        ? 'As avaliações aparecerão aqui quando forem registradas.'
                        : 'Abra um livro da biblioteca e registre sua avaliação.'}
                    </p>
                  </div>
                  {!visitor && (
                    <Button asChild variant="outline">
                      <Link href="/biblioteca">
                        Meus livros
                        <ArrowRight size={17} />
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </section>
          </>
        ) : (
          <section className="restored-profile-private">
            <LockKeyhole size={34} />
            <h2>Este perfil é privado.</h2>
            <p>
              Os favoritos, as avaliações e as informações de leitura ficam ocultos na prévia de
              visitante.
            </p>
            <Button asChild variant="outline">
              <Link href="/configuracoes">Rever privacidade</Link>
            </Button>
          </section>
        )}
        {!visitor && (
          <p className="restored-profile-local-note">
            Seu perfil e suas avaliações são salvos na sua conta.
          </p>
        )}
      </div>
    </main>
  )
}

const settingsSections = [
  { id: 'profile', label: 'Perfil', icon: UserRound },
  { id: 'account', label: 'Conta', icon: KeyRound },
  { id: 'purchases', label: 'Compras', icon: ReceiptText },
  { id: 'support', label: 'Suporte', icon: CircleHelp },
] as const
type SettingsSection = (typeof settingsSections)[number]['id']

export function Settings() {
  const { state, setState, notify, books, bookById, authors, refreshAccount, logout, ordersReady } =
    useStore()
  const router = useRouter()
  const [tab, setTab] = useState<SettingsSection>('profile')
  const [draft, setDraft] = useState(state.profile)
  const [error, setError] = useState('')
  const [accountFeedback, setAccountFeedback] = useState<{ text: string; error: boolean } | null>(
    null,
  )
  const [avatarBusy, setAvatarBusy] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.profile)
  const favorite = bookById(draft.favoriteBook)
  const latestOrder = state.orders[0]
  async function avatar(file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1_000_000) {
      setError('Escolha uma imagem PNG, JPEG ou WebP de até 1 MB.')
      return
    }
    setAvatarBusy(true)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      const context = canvas.getContext('2d')
      if (!context) {
        bitmap.close()
        throw Error()
      }
      const side = Math.min(bitmap.width, bitmap.height)
      context.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        256,
        256,
      )
      bitmap.close()
      setDraft((d) => ({ ...d, avatar: canvas.toDataURL('image/webp', 0.8) }))
      setError('')
    } catch {
      setError('Não foi possível abrir esta imagem. Tente outra.')
    } finally {
      setAvatarBusy(false)
    }
  }
  const [saving, setSaving] = useState(false)
  async function save(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    if (!draft.name.trim()) {
      setError('Preencha o nome do perfil.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api('/account/profile', {
        method: 'PATCH',
        json: {
          fullName: draft.name.trim(),
          favoriteBookId: draft.favoriteBook || null,
          favoriteAuthorId: draft.favoriteAuthorId || null,
          isPublic: draft.isPublic,
          showReadCount: draft.showRead,
        },
      })
      if (draft.avatar !== state.profile.avatar && state.userId) {
        if (draft.avatar.startsWith('data:')) {
          const data = new FormData()
          data.append('avatar', await (await fetch(draft.avatar)).blob(), 'avatar.webp')
          await api(`/users/${state.userId}/avatar`, { method: 'POST', body: data })
        } else if (!draft.avatar) await api(`/users/${state.userId}/avatar`, { method: 'DELETE' })
      }
      await refreshAccount()
      notify('Perfil salvo na sua conta.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar o perfil.')
    } finally {
      setSaving(false)
    }
  }
  useEffect(() => {
    setDraft(state.profile)
  }, [state.profile])
  async function updateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    try {
      await api('/account/profile', {
        method: 'PATCH',
        json: {
          email: String(values.get('email')).trim(),
          currentPassword: String(values.get('currentPassword')),
        },
      })
      await logout().catch(() => {})
      notify('E-mail alterado. Entre novamente.')
      router.replace('/entrar')
    } catch (e) {
      setAccountFeedback({
        text: e instanceof Error ? e.message : 'Não foi possível alterar o e-mail.',
        error: true,
      })
    }
  }
  async function simulatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    if (values.get('password') !== values.get('confirm')) {
      setAccountFeedback({ text: 'As novas senhas precisam ser iguais.', error: true })
      return
    }
    try {
      await api('/account/password', {
        method: 'POST',
        json: {
          currentPassword: String(values.get('currentPassword')),
          password: String(values.get('password')),
          passwordConfirmation: String(values.get('confirm')),
        },
      })
      await logout().catch(() => {})
      form.reset()
      notify('Senha alterada. Entre novamente.')
      router.replace('/entrar')
    } catch (e) {
      setAccountFeedback({
        text: e instanceof Error ? e.message : 'Não foi possível alterar a senha.',
        error: true,
      })
    }
  }
  return (
    <main className="page restored-settings" id="main">
      <header className="restored-settings-page-heading">
        <h1>Configurações</h1>
      </header>
      <div className="restored-settings-grid">
        <aside className="restored-settings-sidebar">
          <div className="restored-settings-identity">
            <span className="restored-settings-nav-avatar">
              {state.profile.avatar ? (
                <img src={state.profile.avatar} alt="" />
              ) : (
                <UserInitials name={state.profile.name} />
              )}
            </span>
            <div>
              <strong>{state.profile.name}</strong>
              <small>Minha conta</small>
            </div>
          </div>
          <nav aria-label="Seções das configurações" className="restored-settings-nav">
            {settingsSections.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant="ghost"
                className="restored-settings-nav-button"
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => {
                  setTab(id)
                  setAccountFeedback(null)
                }}
              >
                <Icon size={18} />
                {label}
                {id === 'profile' && dirty && (
                  <span className="restored-settings-pending" aria-label="Alterações pendentes" />
                )}
              </Button>
            ))}
          </nav>
          <div className="restored-settings-shortcuts">
            <p>Atalhos</p>
            <Link href="/biblioteca">
              <BookOpen size={17} />
              Meus livros
              <ArrowUpRight size={14} />
            </Link>
            <Link href="/pedidos">
              <ReceiptText size={17} />
              Meus pedidos
              <ArrowUpRight size={14} />
            </Link>
            <Link href="/perfil">
              <ArrowLeft size={17} />
              Voltar ao perfil
            </Link>
          </div>
        </aside>
        <div className="restored-settings-content">
          {tab === 'profile' && (
            <section id="settings-profile" aria-labelledby="settings-profile-title">
              <h2 className="restored-settings-title" id="settings-profile-title">
                Seu jeito de aparecer.
              </h2>
              <p className="restored-settings-lead">
                Escolha como você quer ser reconhecido e o que deseja compartilhar.
              </p>
              <form onSubmit={save}>
                <div className="restored-settings-profile-grid">
                  <div>
                    <label className="field">
                      Nome no perfil
                      <Input
                        value={draft.name}
                        maxLength={100}
                        autoComplete="name"
                        required
                        onChange={(event) => setDraft((d) => ({ ...d, name: event.target.value }))}
                      />
                      <small>É o nome que aparece no seu perfil e nas suas avaliações.</small>
                    </label>
                    <fieldset className="restored-settings-privacy">
                      <legend className="sr-only">Privacidade do perfil</legend>
                      <label>
                        <input
                          type="checkbox"
                          checked={draft.isPublic}
                          onChange={(event) =>
                            setDraft((d) => ({ ...d, isPublic: event.target.checked }))
                          }
                        />
                        <span>
                          Permitir visitas na prévia do perfil
                          <small>
                            Mostra nome, foto, favoritos e avaliações em “Ver como visitante”. Seu
                            e-mail e suas compras ficam privados.
                          </small>
                        </span>
                      </label>
                      <label className={!draft.isPublic ? 'is-unavailable' : undefined}>
                        <input
                          type="checkbox"
                          checked={draft.showRead}
                          disabled={!draft.isPublic}
                          onChange={(event) =>
                            setDraft((d) => ({ ...d, showRead: event.target.checked }))
                          }
                        />
                        <span>
                          Mostrar meus livros concluídos
                          <small>
                            Exibe apenas a quantidade de livros concluídos na prévia de visitante.
                          </small>
                        </span>
                      </label>
                      <p className="restored-settings-hint">
                        Você controla o que outros leitores podem ver no seu perfil.
                      </p>
                    </fieldset>
                  </div>
                  <div className="restored-settings-photo">
                    <p>Foto do perfil</p>
                    <span className="restored-settings-photo-circle">
                      {draft.avatar ? (
                        <img src={draft.avatar} alt="Foto selecionada" />
                      ) : (
                        <UserInitials name={draft.name} />
                      )}
                    </span>
                    <input
                      ref={photoInput}
                      className="sr-only"
                      type="file"
                      tabIndex={-1}
                      accept="image/png,image/jpeg,image/webp"
                      aria-label="Selecionar foto do perfil"
                      onChange={(event) => {
                        void avatar(event.target.files?.[0])
                        event.target.value = ''
                      }}
                      disabled={avatarBusy}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => photoInput.current?.click()}
                      disabled={avatarBusy}
                    >
                      <ImagePlus size={17} />
                      {avatarBusy ? 'Preparando…' : 'Alterar foto'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="restored-settings-remove-photo"
                      disabled={!draft.avatar || avatarBusy}
                      onClick={() => setDraft((d) => ({ ...d, avatar: '' }))}
                    >
                      Remover foto
                    </Button>
                    <small>
                      PNG, JPEG ou WebP
                      <br />
                      Até 1 MB
                    </small>
                  </div>
                </div>
                <section
                  className="restored-settings-favorites"
                  id="favoritos"
                  aria-labelledby="settings-favorites-title"
                >
                  <h3 id="settings-favorites-title">Histórias que combinam com você</h3>
                  <p>As escolhas que dão um pouco mais de você ao perfil.</p>
                  <div className="restored-settings-favorite-fields">
                    <div className="field">
                      <label htmlFor="settings-favorite-book">Livro favorito</label>
                      <select
                        id="settings-favorite-book"
                        value={draft.favoriteBook}
                        onChange={(event) =>
                          setDraft((d) => ({ ...d, favoriteBook: Number(event.target.value) }))
                        }
                      >
                        <option value="0">Ainda não escolhi</option>
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title}
                          </option>
                        ))}
                      </select>
                      {favorite && (
                        <div className="restored-settings-favorite-preview">
                          <BookCover book={favorite} className="restored-settings-cover-preview" />
                          <span>
                            <strong>{favorite.title}</strong>
                            <small>{favorite.author}</small>
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="field">
                      <label htmlFor="settings-favorite-author">Autor favorito</label>
                      <select
                        id="settings-favorite-author"
                        value={draft.favoriteAuthorId ?? ''}
                        onChange={(event) =>
                          setDraft((d) => ({
                            ...d,
                            favoriteAuthorId: Number(event.target.value) || null,
                            favoriteAuthor:
                              authors.find((a) => a.id === Number(event.target.value))?.name ?? '',
                          }))
                        }
                      >
                        <option value="">Ainda não escolhi</option>
                        {authors.map((author) => (
                          <option key={author.id} value={author.id}>
                            {author.name}
                          </option>
                        ))}
                      </select>
                      <div className="restored-settings-favorite-preview">
                        <span className="restored-settings-author-preview">
                          <UserInitials name={draft.favoriteAuthor || '?'} />
                        </span>
                        <span>
                          <strong>
                            {draft.favoriteAuthor || 'Escolha uma voz para acompanhar'}
                          </strong>
                          <small>
                            {draft.favoriteAuthor ? 'Autor favorito' : 'Esta escolha é opcional.'}
                          </small>
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
                {error && (
                  <p role="alert" className="error-message restored-settings-feedback">
                    {error}
                  </p>
                )}
                <footer className="restored-settings-footer">
                  <span role="status">
                    {dirty ? 'Há alterações não salvas.' : 'Dados salvos na sua conta.'}
                  </span>
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!dirty || avatarBusy || saving}
                      onClick={() => {
                        setDraft(state.profile)
                        setError('')
                      }}
                    >
                      Descartar
                    </Button>
                    <Button type="submit" disabled={!dirty || avatarBusy || saving}>
                      <Check size={17} />
                      Salvar alterações
                    </Button>
                  </div>
                </footer>
              </form>
            </section>
          )}
          {tab === 'account' && (
            <section id="settings-account" aria-labelledby="settings-account-title">
              <h2 className="restored-settings-title" id="settings-account-title">
                Conta e segurança
              </h2>
              <p className="restored-settings-lead">
                Confira o e-mail do perfil e experimente os controles de acesso.
              </p>
              <p className="restored-settings-demo-note">
                <ShieldCheck size={19} />
                <span>
                  A alteração de e-mail e senha exige sua senha atual e encerra as sessões
                  existentes.
                </span>
              </p>
              {accountFeedback && (
                <p
                  className={
                    'restored-settings-feedback' + (accountFeedback.error ? ' is-error' : '')
                  }
                  role={accountFeedback.error ? 'alert' : 'status'}
                >
                  {accountFeedback.text}
                </p>
              )}
              <form className="restored-settings-account-form" onSubmit={updateEmail}>
                <label className="field">
                  Senha atual
                  <Input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <h3>E-mail do perfil</h3>
                <p>Confirme sua senha atual para alterar o e-mail da conta.</p>
                <label className="field">
                  E-mail
                  <Input
                    key={state.profile.email}
                    type="email"
                    name="email"
                    defaultValue={state.profile.email}
                    maxLength={254}
                    autoComplete="email"
                    required
                  />
                </label>
                <div className="restored-settings-account-actions">
                  <Button type="submit">Atualizar e-mail</Button>
                </div>
              </form>
              <form
                className="restored-settings-account-form"
                onSubmit={simulatePassword}
                onInput={() => setAccountFeedback(null)}
              >
                <h3>Alterar senha</h3>
                <label className="field">
                  Senha atual
                  <Input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <p>
                  Escolha uma senha de 8 a 32 caracteres. Será necessário entrar novamente após a
                  alteração.
                </p>
                <div className="restored-settings-security-fields">
                  <label className="field">
                    Nova senha
                    <Input
                      name="password"
                      type="password"
                      minLength={8}
                      maxLength={32}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                  <label className="field">
                    Confirmar nova senha
                    <Input
                      name="confirm"
                      type="password"
                      minLength={8}
                      maxLength={32}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                </div>
                <div className="restored-settings-account-actions">
                  <Button type="submit" variant="outline">
                    Alterar senha
                  </Button>
                </div>
              </form>
            </section>
          )}
          {tab === 'purchases' && (
            <section id="settings-purchases" aria-labelledby="settings-purchases-title">
              <h2 className="restored-settings-title" id="settings-purchases-title">
                Suas compras, por aqui.
              </h2>
              <p className="restored-settings-lead">
                Acompanhe os pedidos e conheça as formas de pagamento simulado.
              </p>
              <div className="restored-settings-orders">
                <div>
                  <ReceiptText size={24} />
                  <h3>Meus pedidos</h3>
                </div>
                <p>
                  {!ordersReady
                    ? 'Carregando pedidos…'
                    : state.orders.length
                      ? `${state.orders.length} ${state.orders.length === 1 ? 'pedido simulado registrado' : 'pedidos simulados registrados'} na sua conta.`
                      : 'Você ainda não fez um pedido na sua conta.'}
                </p>
                {latestOrder && (
                  <p className="restored-settings-latest-order">
                    Último pedido:{' '}
                    <time dateTime={latestOrder.createdAt}>
                      {new Intl.DateTimeFormat('pt-BR').format(new Date(latestOrder.createdAt))}
                    </time>
                    <strong>{money(latestOrder.total)}</strong>
                  </p>
                )}
                <Button asChild variant="outline">
                  <Link href="/pedidos">
                    Ver meus pedidos
                    <ArrowRight size={17} />
                  </Link>
                </Button>
              </div>
              <h3 className="restored-settings-payment-title">Formas de pagamento</h3>
              <p className="restored-settings-payment-copy">
                Escolha durante a compra. Nenhum pagamento desta versão gera cobrança.
              </p>
              <div className="restored-settings-payment-methods">
                <div>
                  <QrCode size={24} />
                  <div>
                    <h4>Pix</h4>
                    <p>À vista, com confirmação simulada.</p>
                  </div>
                </div>
                <div>
                  <CreditCard size={24} />
                  <div>
                    <h4>Cartão</h4>
                    <p>De 1 a 3 parcelas, sem juros na simulação.</p>
                  </div>
                </div>
              </div>
              <p className="restored-settings-hint">
                Não cadastramos cartões. A simulação não pede nem salva dados de cartão.
              </p>
              <div className="restored-settings-purchase-actions">
                <Button asChild>
                  <Link href="/carrinho">
                    Ir para o carrinho
                    <ArrowRight size={17} />
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/">Continuar descobrindo</Link>
                </Button>
              </div>
            </section>
          )}
          {tab === 'support' && (
            <section id="settings-support" aria-labelledby="settings-support-title">
              <h2 className="restored-settings-title" id="settings-support-title">
                Precisa de uma mão?
              </h2>
              <p className="restored-settings-lead">
                Respostas rápidas sobre sua conta e seus livros.
              </p>
              <div className="restored-settings-faq">
                <details open>
                  <summary>Onde encontro meus livros comprados?</summary>
                  <p>
                    Abra <Link href="/biblioteca">Meus livros</Link> no menu da sua conta. Depois de
                    ter o pagamento simulado aprovado, os títulos entram na biblioteca da sua conta,
                    prontos para a leitura.
                  </p>
                </details>
                <details>
                  <summary>Como funciona a alteração de senha?</summary>
                  <p>
                    Em Conta, informe sua senha atual e a nova senha. A alteração encerra suas
                    sessões e exige um novo login. A recuperação por e-mail ainda não está
                    disponível.
                  </p>
                </details>
                <details>
                  <summary>O que outras pessoas podem ver no meu perfil?</summary>
                  <p>
                    Use <Link href="/perfil">Ver como visitante</Link> para abrir seu perfil
                    público. Nas preferências de Perfil, escolha se ela mostra seu nome, foto,
                    favoritos, avaliações e a quantidade de livros concluídos. E-mail e compras
                    ficam privados.
                  </p>
                </details>
                <details>
                  <summary>Como funciona o pagamento desta versão?</summary>
                  <p>
                    O pagamento é simulado: Pix à vista ou cartão em até 3 parcelas, sem cobrança
                    real. O parcelamento não altera o total do pedido e não exige dados de cartão.
                  </p>
                </details>
                <details>
                  <summary>Como cancelar ou pedir ajuda com uma compra?</summary>
                  <p>
                    Consulte <Link href="/pedidos">Meus pedidos</Link> para conferir os detalhes da
                    simulação. Cancelamento, reembolso e atendimento de compras reais ainda não
                    estão disponíveis na sua conta.
                  </p>
                </details>
                <details>
                  <summary>Onde ajusto a aparência da leitura?</summary>
                  <p>
                    Abra um livro na <Link href="/biblioteca">biblioteca</Link> e use o botão “Aa”
                    do leitor para escolher tema, tamanho das letras e espaçamento. Essas
                    preferências ficam salvas neste navegador.
                  </p>
                </details>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
