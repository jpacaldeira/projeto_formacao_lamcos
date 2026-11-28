import { useCallback, useRef, useState, type ComponentRef } from 'react'
import { Image } from 'expo-image'
import { Link, Redirect, useFocusEffect } from 'expo-router'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSession } from '../lib/session'
import { Status } from '../ui/status'
import { colors, layout, serif } from '../ui/theme'

export default function LoginScreen() {
  const { session, restoring, restoreError, retryRestore, signIn } = useSession()
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null)
  const submitting = useRef<AbortController | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useFocusEffect(useCallback(() => () => {
    submitting.current?.abort()
    setBusy(false)
  }, []))

  async function submit() {
    if (submitting.current) return
    if (!email.trim() || !password) {
      setError('Preencha o e-mail e a senha.')
      return
    }

    const attempt = new AbortController()
    submitting.current = attempt
    setBusy(true)
    setError(undefined)
    try {
      await signIn(email.trim(), password, attempt.signal)
      if (!attempt.signal.aborted) setPassword('')
    } catch (failure) {
      if (!attempt.signal.aborted) {
        setError(failure instanceof Error ? failure.message : 'Não foi possível entrar. Tente novamente.')
      }
    } finally {
      submitting.current = null
      if (!attempt.signal.aborted) setBusy(false)
    }
  }

  if (session) return <Redirect href="/biblioteca" />

  return (
    <SafeAreaView style={layout.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[layout.frame, styles.content]}
        >
          <Link href="/" asChild>
            <Pressable accessibilityRole="link" style={styles.back}>
              <Text style={styles.backText}>‹  Catálogo</Text>
            </Pressable>
          </Link>
          {restoring ? (
            <Status title="Recuperando sua sessão" loading />
          ) : restoreError ? (
            <Status title="Sessão indisponível" message={restoreError} retry={retryRestore} />
          ) : (
            <View style={styles.form}>
              <View style={styles.intro}>
                <Image
                  source={require('../../assets/orelha-simbolo.svg')}
                  style={styles.mark}
                  contentFit="contain"
                  accessible={false}
                />
                <Text accessibilityRole="header" style={styles.title}>Entre na Orelha</Text>
                <Text style={styles.description}>Acesse os livros e o progresso da sua conta.</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>E-mail</Text>
                <TextInput
                  accessibilityLabel="E-mail"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  autoCorrect={false}
                  editable={!busy}
                  maxLength={254}
                  value={email}
                  onChangeText={setEmail}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordInput.current?.focus()}
                  style={styles.input}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Senha</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    ref={passwordInput}
                    accessibilityLabel="Senha"
                    autoCapitalize="none"
                    autoComplete="current-password"
                    secureTextEntry={!showPassword}
                    editable={!busy}
                    value={password}
                    onChangeText={setPassword}
                    returnKeyType="go"
                    onSubmitEditing={() => void submit()}
                    style={styles.password}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    onPress={() => setShowPassword((visible) => !visible)}
                    style={styles.toggle}
                  >
                    <Text style={styles.backText}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text>
                  </Pressable>
                </View>
              </View>
              {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: busy, busy }}
                disabled={busy}
                onPress={() => void submit()}
                style={({ pressed }) => [styles.submit, (pressed || busy) && styles.pressed]}
              >
                <Text style={styles.submitText}>{busy ? 'Entrando…' : 'Entrar'}</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, maxWidth: 520, paddingBottom: 32 },
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingEnd: 12 },
  backText: { color: colors.cream, fontSize: 15, fontWeight: '600' },
  form: { flexGrow: 1, justifyContent: 'center', gap: 18, paddingVertical: 24 },
  intro: { gap: 6, marginBottom: 8 },
  mark: { width: 42, height: 35, marginBottom: 6 },
  title: { color: colors.cream, fontFamily: serif, fontSize: 36, letterSpacing: -0.7 },
  description: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  field: { gap: 8 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  input: {
    minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.recess, color: colors.text, fontSize: 16, paddingHorizontal: 14,
  },
  passwordRow: {
    minHeight: 54, flexDirection: 'row', alignItems: 'stretch', borderWidth: 1,
    borderColor: colors.line, borderRadius: 12, backgroundColor: colors.recess,
  },
  password: { flex: 1, minWidth: 0, color: colors.text, fontSize: 16, paddingHorizontal: 14 },
  toggle: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  error: { color: colors.error, fontSize: 15, lineHeight: 21 },
  submit: {
    minHeight: 54, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16,
    backgroundColor: colors.cream, borderRadius: 12, marginTop: 4,
  },
  submitText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.82 },
})
