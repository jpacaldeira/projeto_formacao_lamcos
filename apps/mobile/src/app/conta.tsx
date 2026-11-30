import { useEffect, useRef, useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { Link, Redirect } from 'expo-router'
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { accountError, type Session } from '../lib/account'
import { getBook, type NamedRelation } from '../lib/catalog'
import { Avatar } from '../ui/avatar'
import { FavoritePicker } from '../ui/favorite-picker'
import { ApiError } from '../lib/api'
import { canBuy } from '../lib/commerce'
import { useSession } from '../lib/session'
import { checkoutStyles as shared } from '../ui/checkout'
import { Status } from '../ui/status'
import { colors, layout, serif } from '../ui/theme'

type Section = 'profile' | 'email' | 'password'

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={shared.linkText}>{label}</Text>
      <TextInput {...props} accessibilityLabel={label} selectionColor={colors.cream} style={styles.input} />
    </View>
  )
}

function PrivacySwitch({ label, value, disabled, onChange }: {
  label: string
  value: boolean
  disabled: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <View style={styles.setting}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} disabled={disabled} onValueChange={onChange}
        trackColor={{ false: colors.line, true: '#897b9d' }} thumbColor={colors.cream} />
    </View>
  )
}

function AccountForm({ session, section, onSaving }: {
  session: Session
  section: Section
  onSaving: (busy: boolean) => void
}) {
  const { saveProfile, changeAvatar, changePassword, expireSession } = useSession()
  const { user } = session
  const [name, setName] = useState(user.fullName ?? '')
  const [isPublic, setPublic] = useState(user.isPublic)
  const [showReadCount, setShowReadCount] = useState(user.showReadCount)
  const [favoriteBook, setFavoriteBook] = useState<NamedRelation | null>(() =>
    user.favoriteBookId ? { id: user.favoriteBookId, name: 'Livro selecionado' } : null)
  const [favoriteAuthor, setFavoriteAuthor] = useState<NamedRelation | null>(() =>
    user.favoriteAuthorId ? { id: user.favoriteAuthorId, name: user.favoriteAuthorName || 'Autor selecionado' } : null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [email, setEmail] = useState(user.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)

  const profile = section === 'profile'
  useEffect(() => {
    if (!profile || !user.favoriteBookId) return
    const controller = new AbortController()
    getBook(user.favoriteBookId, controller.signal).then(({ id, title }) => {
      if (!controller.signal.aborted) {
        setFavoriteBook((current) => current?.id === id ? { id, name: title } : current)
      }
    }).catch(() => undefined)
    return () => controller.abort()
  }, [profile, user.favoriteBookId])
  const changeEmail = section === 'email'
  const editingCredentials = !profile
  const dirty = profile
    ? name.trim() !== (user.fullName ?? '') || isPublic !== user.isPublic || showReadCount !== user.showReadCount
      || (favoriteBook?.id ?? null) !== (user.favoriteBookId ?? null)
      || (favoriteAuthor?.id ?? null) !== (user.favoriteAuthorId ?? null)
    : changeEmail ? email.trim() !== user.email && !!currentPassword : !!(currentPassword && password && confirmation)
  const disabled = busy || avatarBusy || !dirty
  const action = profile ? 'Salvar perfil' : changeEmail ? 'Atualizar e-mail' : 'Alterar senha'

  async function updateAvatar(remove: boolean) {
    if (saving.current) return
    saving.current = true
    setAvatarBusy(true)
    onSaving(true)
    setError(undefined)
    setNotice(undefined)
    try {
      let form: FormData | null = null
      if (!remove) {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
        if (result.canceled) return
        const asset = result.assets[0]
        const type = asset.file?.type || asset.mimeType ||
          (asset.uri.match(/\.png$/i) ? 'image/png' : asset.uri.match(/\.webp$/i) ? 'image/webp' : 'image/jpeg')
        const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[type]
        if (!ext || (asset.file?.size ?? asset.fileSize ?? 0) > 2 * 1024 * 1024) {
          throw new Error('Escolha uma foto JPG, PNG ou WebP de até 2 MB.')
        }
        form = new FormData()
        const name = 'avatar.' + ext
        if (asset.file) form.append('avatar', asset.file, name)
        else if (Platform.OS !== 'web') form.append('avatar', { uri: asset.uri, name, type } as unknown as Blob)
        else throw new Error('Não foi possível ler a foto selecionada.')
      }
      await changeAvatar(form)
      setNotice(remove ? 'Foto removida.' : 'Foto atualizada.')
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) void expireSession(session.token).catch(() => undefined)
      else setError(accountError(failure, 'Não foi possível atualizar a foto.'))
    } finally {
      saving.current = false
      setAvatarBusy(false)
      onSaving(false)
    }
  }

  async function submit() {
    if (disabled || saving.current) return
    setNotice(undefined)
    if (profile && name !== (user.fullName ?? '') && !name.trim()) {
      setError('Informe seu nome.')
      return
    }
    if (changeEmail && !email.trim()) {
      setError('Informe o novo e-mail.')
      return
    }
    if (section === 'password' && (password.length < 8 || password.length > 32 || password !== confirmation)) {
      setError(password.length < 8 || password.length > 32
        ? 'Use de 8 a 32 caracteres na nova senha.'
        : 'As senhas precisam ser iguais.')
      return
    }
    setError(undefined)
    saving.current = true
    setBusy(true)
    onSaving(true)
    try {
      if (profile) {
        await saveProfile({
          ...(name.trim() !== (user.fullName ?? '') && { fullName: name.trim() }),
          ...(isPublic !== user.isPublic && { isPublic }),
          ...(showReadCount !== user.showReadCount && { showReadCount }),
          ...((favoriteBook?.id ?? null) !== (user.favoriteBookId ?? null) && { favoriteBookId: favoriteBook?.id ?? null }),
          ...((favoriteAuthor?.id ?? null) !== (user.favoriteAuthorId ?? null) && { favoriteAuthorId: favoriteAuthor?.id ?? null }),
        })
        setNotice('Perfil atualizado.')
      } else if (changeEmail) {
        await saveProfile({ email: email.trim(), currentPassword })
      } else {
        await changePassword({ currentPassword, password, passwordConfirmation: confirmation })
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) {
        void expireSession(session.token).catch(() => undefined)
      } else {
        setError(accountError(failure, 'Não foi possível salvar. Tente novamente.'))
      }
    } finally {
      saving.current = false
      setBusy(false)
      onSaving(false)
    }
  }

  return (
    <View style={shared.surface}>
      <Text accessibilityRole="header" style={shared.sectionTitle}>
        {profile ? 'Dados do perfil' : changeEmail ? 'E-mail da conta' : 'Senha da conta'}
      </Text>
      {profile && (
        <>
          <View style={styles.photo}>
            <Avatar name={user.fullName || user.email} path={user.avatarUrl} token={session.token} size={63} version={user.updatedAt} />
            <View style={styles.photoActions}>
              <Pressable accessibilityRole="button" style={shared.back} disabled={avatarBusy || busy} onPress={() => void updateAvatar(false)}>
                <Text style={shared.linkText}>{avatarBusy ? 'Atualizando foto…' : 'Alterar foto'}</Text>
              </Pressable>
              {user.avatarUrl && <Pressable accessibilityRole="button" style={shared.back} disabled={avatarBusy || busy} onPress={() => void updateAvatar(true)}>
                <Text style={shared.error}>Remover foto</Text>
              </Pressable>}
            </View>
          </View>
          <Field label="Nome" autoComplete="name" value={name} onChangeText={setName} maxLength={255} editable={!busy} />
          {user.role === 'reader' && (
            <View style={shared.section}>
              <PrivacySwitch label="Perfil público" value={isPublic} disabled={busy} onChange={setPublic} />
              {isPublic && (
                <PrivacySwitch label="Mostrar livros concluídos no perfil"
                  value={showReadCount} disabled={busy} onChange={setShowReadCount} />
              )}
              <FavoritePicker label="Livro favorito" kind="books" selected={favoriteBook} disabled={busy || avatarBusy} onSelect={setFavoriteBook} />
              <FavoritePicker label="Autor favorito" kind="authors" selected={favoriteAuthor} disabled={busy || avatarBusy} onSelect={setFavoriteAuthor} />
            </View>
          )}
        </>
      )}
      {changeEmail && (
        <Field label="Novo e-mail" autoComplete="email" keyboardType="email-address" autoCapitalize="none"
          autoCorrect={false} value={email} onChangeText={setEmail} maxLength={254} editable={!busy} />
      )}
      {editingCredentials && (
        <Field label="Senha atual" autoComplete="current-password" secureTextEntry
          value={currentPassword} onChangeText={setCurrentPassword} editable={!busy} />
      )}
      {section === 'password' && (
        <>
          <Field label="Nova senha" autoComplete="new-password" secureTextEntry
            value={password} onChangeText={setPassword} maxLength={32} editable={!busy} />
          <Text style={shared.muted}>De 8 a 32 caracteres.</Text>
          <Field label="Confirme a nova senha" autoComplete="new-password" secureTextEntry
            value={confirmation} onChangeText={setConfirmation} maxLength={32} editable={!busy} />
        </>
      )}
      {editingCredentials && (
        <Text style={shared.muted}>Você precisará entrar de novo após salvar.</Text>
      )}
      {error && <Text accessibilityRole="alert" style={shared.error}>{error}</Text>}
      {notice && <Text accessibilityLiveRegion="polite" style={shared.linkText}>{notice}</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy }} disabled={disabled}
        onPress={() => void submit()} style={[shared.primary, disabled && shared.disabled]}>
        <Text style={shared.primaryText}>{busy ? 'Salvando…' : action}</Text>
      </Pressable>
    </View>
  )
}

const questions = [
  ['Onde encontro meus livros?', 'Abra Meus livros. Os títulos entram na biblioteca depois da aprovação do pagamento simulado.'],
  ['Como funciona a compra?', 'O pagamento é simulado. Você pode escolher Pix à vista ou cartão em até três vezes sem juros. Confira o status em Meus pedidos.'],
  ['Quem pode ver meu perfil?', 'Se o perfil estiver público, outros leitores podem ver seu nome, foto, favoritos e avaliações visíveis. Você escolhe se a contagem de livros concluídos aparece.'],
  ['Onde mudo a aparência do leitor?', 'Abra um livro e toque em Aa. O tema e os ajustes ficam salvos neste aparelho.'],
] as const

function Help() {
  const [open, setOpen] = useState<number>()
  return (
    <View style={shared.surface}>
      {questions.map(([question, answer], index) => (
        <View key={question} style={styles.helpRow}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === index }}
            onPress={() => setOpen(open === index ? undefined : index)} style={shared.back}>
            <Text style={shared.linkText}>{question}</Text>
          </Pressable>
          {open === index && <Text style={shared.muted}>{answer}</Text>}
        </View>
      ))}
    </View>
  )
}

function AccountContent({ session }: { session: Session }) {
  const { signOut } = useSession()
  const [section, setSection] = useState<Section | 'help'>('profile')
  const [saving, setSaving] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState<string>()

  async function leave() {
    if (leaving) return
    setLeaving(true)
    setLogoutError(undefined)
    try {
      await signOut()
    } catch {
      setLogoutError('Não foi possível encerrar a sessão. Tente novamente.')
    } finally {
      setLeaving(false)
    }
  }

  return (
    <>
      <View style={styles.identity}>
        <Text accessibilityRole="header" style={shared.title}>Minha conta</Text>
        {session.user.fullName && <Text style={styles.name}>{session.user.fullName}</Text>}
        <Text style={shared.muted}>{session.user.email}</Text>
      </View>
      <View style={styles.shortcuts}>
        <Link href="/perfil" asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([shared.secondary, styles.shortcut])}>
            <Text style={shared.linkText}>Meu perfil</Text>
          </Pressable>
        </Link>
        <Link href="/biblioteca" asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([shared.secondary, styles.shortcut])}>
            <Text style={shared.linkText}>Meus livros</Text>
          </Pressable>
        </Link>
        {canBuy(session.user) && (
          <Link href="/pedidos" asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([shared.secondary, styles.shortcut])}>
              <Text style={shared.linkText}>Meus pedidos</Text>
            </Pressable>
          </Link>
        )}
      </View>
      <View style={styles.tabs}>
        {([['profile', 'Perfil'], ['email', 'E-mail'], ['password', 'Senha'], ['help', 'Ajuda']] as const).map(([id, label]) => (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: section === id, disabled: saving }} disabled={saving}
            onPress={() => setSection(id)} style={[styles.tab, section === id && styles.selected]}>
            <Text style={section === id ? shared.linkText : shared.muted}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {section === 'help' ? <Help /> : <AccountForm key={section} session={session} section={section} onSaving={setSaving} />}
      {logoutError && <Text accessibilityRole="alert" style={shared.error}>{logoutError}</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: leaving || saving, busy: leaving }}
        disabled={leaving || saving} onPress={() => void leave()} style={shared.back}>
        <Text style={shared.error}>{leaving ? 'Saindo…' : 'Sair da conta'}</Text>
      </Pressable>
    </>
  )
}

export default function AccountScreen() {
  const { session, restoring, restoreError, retryRestore } = useSession()
  if (!session && !restoring && !restoreError) {
    return <Redirect href={{ pathname: '/entrar', params: { next: 'conta' } }} />
  }

  return (
    <SafeAreaView style={layout.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[layout.frame, shared.content]}>
          <Link href="/" dismissTo asChild>
            <Pressable accessibilityRole="link" style={shared.back}><Text style={shared.linkText}>‹  Catálogo</Text></Pressable>
          </Link>
          {restoring ? <Status title="Recuperando sua sessão" loading />
            : restoreError ? <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
              : session && <AccountContent key={session.user.id} session={session} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  helpRow: { paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  photo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  identity: { gap: 6 },
  name: { color: colors.text, fontFamily: serif, fontSize: 23 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shortcut: { flexGrow: 1 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 1, borderColor: colors.line },
  tab: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderBottomWidth: 2, borderColor: 'transparent' },
  selected: { borderColor: colors.cream },
  field: { gap: 8 },
  input: {
    minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.recess, color: colors.text, fontSize: 16, paddingHorizontal: 14,
  },
  setting: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 },
  settingLabel: { flex: 1, color: colors.text, fontSize: 15 },
})
