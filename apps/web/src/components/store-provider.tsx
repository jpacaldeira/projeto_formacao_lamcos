'use client'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from 'react'
import { initialState, restoreState, STORAGE_KEY, type DemoState } from '@/lib/demo-state'
type Store = {
  state: DemoState
  setState: Dispatch<SetStateAction<DemoState>>
  ready: boolean
  notify: (text: string) => void
}
const Context = createContext<Store | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState)
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    try {
      setState(restoreState(localStorage.getItem(STORAGE_KEY)))
    } catch {
      setStorageError(true)
    }
    setReady(true)
  }, [])
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        setStorageError(true)
      }
  }, [state, ready])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(t)
  }, [notice])
  const notify = useCallback((text: string) => setNotice(text), [])
  return (
    <Context.Provider value={{ state, setState, ready, notify }}>
      {children}
      {storageError && (
        <div role="alert" className="storage-alert">
          O navegador não conseguiu salvar os dados. As alterações desta sessão podem ser perdidas
          ao atualizar.
        </div>
      )}
      <div role="status" aria-live="polite" className={notice ? 'toast' : 'sr-only'}>
        {notice}
      </div>
    </Context.Provider>
  )
}
export function useStore() {
  const store = useContext(Context)
  if (!store) throw Error('StoreProvider ausente')
  return store
}
