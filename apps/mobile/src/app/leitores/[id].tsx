import { useCallback, useState } from 'react'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../../lib/api'
import { getReaderProfile, type ReaderProfile } from '../../lib/profile'
import { libraryBookId } from '../../lib/reader'
import { checkoutStyles as shared } from '../../ui/checkout'
import { ProfileView } from '../../ui/profile'
import { Status } from '../../ui/status'
import { layout } from '../../ui/theme'

export default function ReaderProfileScreen() {
  const { id: param } = useLocalSearchParams<{ id?: string }>()
  const id = libraryBookId(param)
  const router = useRouter()
  const [profile, setProfile] = useState<ReaderProfile>()
  const [error, setError] = useState<{ id: number; message: string; missing: boolean }>()
  const [attempt, setAttempt] = useState(0)

  useFocusEffect(useCallback(() => {
    if (!id) return
    const controller = new AbortController()
    setError(undefined)
    setProfile(undefined)
    getReaderProfile(id, controller.signal).then((value) => {
      if (!controller.signal.aborted) setProfile(value)
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError({
        id, missing: failure instanceof ApiError && failure.status === 404,
        message: failure instanceof Error ? failure.message : 'Tente novamente.',
      })
    })
    return () => controller.abort()
  }, [attempt, id]))

  return (
    <SafeAreaView style={layout.screen}>
      <ScrollView contentContainerStyle={[layout.frame, shared.content]}>
        <Pressable accessibilityRole="button" style={shared.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
          <Text style={shared.linkText}>‹  Voltar</Text>
        </Pressable>
        {!id || (error?.id === id && error?.missing) ? <Status title="Perfil indisponível" />
          : error && error.id === id ? <Status title="Não foi possível carregar o perfil" message={error.message}
            retry={() => setAttempt((value) => value + 1)} />
            : profile && profile.id === id ? <ProfileView key={id} profile={profile} />
              : <Status title="Carregando perfil" loading />}
      </ScrollView>
    </SafeAreaView>
  )
}
