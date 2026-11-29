import { useRef, useState } from 'react'
import { Link, Redirect } from 'expo-router'
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { accountError, type Session } from '../lib/account'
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
  const { saveProfile, changePassword, expireSession } = useSession()
  const { user } = session
  const [name, setName] = useState(user.fullName ?? '')
  const [isPublic, setPublic] = useState(user.isPublic)
  const [showReadCount, setShowReadCount] = useState(user.showReadCount)
  const [email, setEmail] = useState(user.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)

  const profile = section === 'profile'
  const changeEmail = section === 'email'
  const editingCredentials = !profile
  const dirty = profile
    ? name.trim() !== (user.fullName ?? '') || isPublic !== user.isPublic || showReadCount !== user.showReadCount
    : changeEmail ? email.trim() !== user.email && !!currentPassword : !!(currentPassword && password && confirmation)
  const disabled = busy || !dirty
  const action = profile ? 'Salvar perfil' : changeEmail ? 'Atualizar e-mail' : 'Alterar senha'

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
          <Field label="Nome" autoComplete="name" value={name} onChangeText={setName} maxLength={255} editable={!busy} />
          {user.role === 'reader' && (
            <View style={shared.section}>
              <PrivacySwitch label="Perfil público" value={isPublic} disabled={busy} onChange={setPublic} />
              {isPublic && (
                <PrivacySwitch label="Mostrar livros concluídos no perfil"
                  value={showReadCount} disabled={busy} onChange={setShowReadCount} />
              )}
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

function AccountContent({ session }: { session: Session }) {
  const { signOut } = useSession()
  const [section, setSection] = useState<Section>('profile')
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
        {([['profile', 'Perfil'], ['email', 'E-mail'], ['password', 'Senha']] as const).map(([id, label]) => (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: section === id, disabled: saving }} disabled={saving}
            onPress={() => setSection(id)} style={[styles.tab, section === id && styles.selected]}>
            <Text style={section === id ? shared.linkText : shared.muted}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <AccountForm key={section} session={session} section={section} onSaving={setSaving} />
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
