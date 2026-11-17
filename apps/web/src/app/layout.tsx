import type { Metadata } from 'next'
import { StoreProvider } from '@/components/store-provider'
import './globals.css'
import './restored-storefront.css'
import './restored-commerce.css'
import './restored-account.css'
import './restored-reading.css'
export const metadata: Metadata = {
  title: { default: 'Orelha — sua próxima leitura', template: '%s · Orelha' },
  description: 'Demonstração da livraria Orelha: catálogo, biblioteca e leitor de ebooks.',
  robots: { index: false, follow: false },
  icons: { icon: '/orelha-simbolo.svg' },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" data-scroll-behavior="smooth">
      <body className="storefront-restored">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  )
}
