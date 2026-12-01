import { createContext, forwardRef, useContext, useEffect, useState, type ComponentRef, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'

export const nativeMotion = Platform.OS !== 'web'
const ReducedMotion = createContext(false)

export function MotionPreferences({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(() =>
    Platform.OS === 'web' && typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (Platform.OS === 'web') {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)')
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value)
    }).catch(() => undefined)
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => {
      active = false
      subscription.remove()
    }
  }, [])

  return <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>
}

export function useReducedMotion() {
  return useContext(ReducedMotion)
}

export function useMotionValue(initial: number) {
  const [value] = useState(() => new Animated.Value(initial))
  return value
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)
type MotionPressableProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }

export const MotionPressable = forwardRef<ComponentRef<typeof Pressable>, MotionPressableProps>(function MotionPressable(
  { style, onPressIn, onPressOut, ...props }, ref,
) {
  const reduced = useReducedMotion()
  const scale = useMotionValue(1)

  useEffect(() => {
    if (reduced) scale.setValue(1)
    return () => scale.stopAnimation()
  }, [reduced, scale])

  function press(event: GestureResponderEvent, pressed: boolean) {
    if (!reduced) {
      Animated.timing(scale, {
        toValue: pressed ? 0.98 : 1,
        duration: pressed ? 105 : 175,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeMotion,
        isInteraction: false,
      }).start()
    }
    if (pressed) onPressIn?.(event)
    else onPressOut?.(event)
  }

  return <AnimatedPressable {...props} ref={ref} style={[style, !reduced && { transform: [{ scale }] }]}
    onPressIn={(event) => press(event, true)} onPressOut={(event) => press(event, false)} />
})
