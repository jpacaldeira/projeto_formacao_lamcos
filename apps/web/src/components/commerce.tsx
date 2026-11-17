'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CreditCard,
  FlaskConical,
  LibraryBig,
  LoaderCircle,
  Plus,
  QrCode,
  ShoppingBag,
  Tablet,
  Trash2,
} from 'lucide-react'
import { bookById, books } from '@/lib/books'
import { installments, money } from '@/lib/utils'
import { purchase } from '@/lib/demo-state'
import { useStore } from './store-provider'
import { BookCover } from './book-cover'
import { Button } from './ui/button'

function paymentDescription(payments: number[]) {
  const groups = new Map<number, number>()
  for (const amount of payments) groups.set(amount, (groups.get(amount) ?? 0) + 1)
  return [...groups].map(([amount, count]) => `${count}x de ${money(amount)}`).join(' + ')
}

function CommerceSteps({ current }: { current: number }) {
  return (
    <ol className="restored-commerce-steps" aria-label="Etapas da compra">
      {['Carrinho', 'Pagamento', 'Confirmação'].map((title, index) => (
        <li
          className={index === current ? 'is-current' : index < current ? 'is-complete' : ''}
          aria-current={index === current ? 'step' : undefined}
          key={title}
        >
          <span className="commerce-step-number">
            {index < current ? <Check size={12} aria-hidden="true" /> : index + 1}
          </span>
          {title}
        </li>
      ))}
    </ol>
  )
}

function LibraryNote() {
  return (
    <div className="commerce-library-note">
      <LibraryBig size={21} aria-hidden="true" />
      <p>
        <strong>Suas histórias, na sua biblioteca</strong>
        Os livros ficam disponíveis para leitura após a aprovação do pedido.
      </p>
    </div>
  )
}

function SimulationCaption() {
  return (
    <p className="commerce-simulation-caption">
      <FlaskConical size={14} aria-hidden="true" />
      Pagamento simulado · sem cobrança real
    </p>
  )
}

export function Cart() {
  const { state, setState, ready, notify } = useStore()
  const [removed, setRemoved] = useState<{ id: number; index: number } | null>(null)
  const list = state.cart.flatMap((id) => {
    const book = bookById(id)
    return book ? [book] : []
  })
  const total = list.reduce((sum, book) => sum + book.price, 0)
  const suggestions = books
    .filter((book) => !state.cart.includes(book.id) && !state.owned.includes(book.id))
    .slice(0, 3)

  function removeBook(id: number) {
    setRemoved({ id, index: state.cart.indexOf(id) })
    setState((current) => ({ ...current, cart: current.cart.filter((item) => item !== id) }))
    notify('Livro removido do carrinho. O total foi atualizado.')
  }

  function undoRemoval() {
    if (!removed) return
    setState((current) => {
      if (current.cart.includes(removed.id) || current.owned.includes(removed.id)) return current
      const cart = [...current.cart]
      cart.splice(Math.min(removed.index, cart.length), 0, removed.id)
      return { ...current, cart }
    })
    setRemoved(null)
    notify('Livro restaurado no carrinho.')
  }

  function addBook(id: number) {
    setState((current) =>
      current.cart.includes(id) || current.owned.includes(id)
        ? current
        : { ...current, cart: [...current.cart, id] },
    )
    setRemoved(null)
    notify('Livro adicionado ao carrinho.')
  }

  if (!ready)
    return <div className="page restored-cart skeleton" aria-label="Carregando carrinho" />

  return (
    <main className="page restored-cart" id="main">
      <nav className="restored-commerce-breadcrumb" aria-label="Localização">
        <Link href="/">Catálogo</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Carrinho</span>
      </nav>
      <div className="restored-commerce-heading">
        <div>
          <h1>Seu carrinho</h1>
          <p>
            {list.length} {list.length === 1 ? 'livro escolhido' : 'livros escolhidos'} para sua
            próxima leitura.
          </p>
        </div>
        <CommerceSteps current={0} />
      </div>

      <div className="restored-commerce-grid">
        <div className="cart-content">
          <section className="cart-list-panel" aria-label="Livros do carrinho">
            {list.length ? (
              list.map((book) => (
                <article className="cart-book-row" key={book.id}>
                  <Link
                    href={'/livros/' + book.id}
                    className="cart-book-cover"
                    aria-label={'Ver ' + book.title}
                  >
                    <BookCover book={book} className="commerce-book-cover" />
                  </Link>
                  <div className="cart-book-copy">
                    <Link href={'/livros/' + book.id}>
                      <h2>{book.title}</h2>
                    </Link>
                    <p>{book.author}</p>
                    <span className="cart-book-format">E-book · {book.format}</span>
                    <Button
                      variant="ghost"
                      className="cart-remove-book"
                      aria-label={'Remover ' + book.title}
                      onClick={() => removeBook(book.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Remover
                    </Button>
                  </div>
                  <strong className="cart-book-price">{money(book.price)}</strong>
                </article>
              ))
            ) : (
              <div className="commerce-empty-state">
                <ShoppingBag size={36} strokeWidth={1.4} aria-hidden="true" />
                <h2>Sua próxima história está esperando.</h2>
                <p>Seu carrinho está vazio. Escolha um livro para começar sua próxima leitura.</p>
                <Button asChild className="commerce-primary-button">
                  <Link href="/">
                    Explorar catálogo <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </section>

          {removed && (
            <div className="cart-undo-removal" role="status">
              <span>Livro removido do carrinho.</span>
              <Button variant="ghost" onClick={undoRemoval}>
                Desfazer
              </Button>
            </div>
          )}

          <div className="cart-digital-note">
            <Tablet size={17} aria-hidden="true" />
            <p>Todos os títulos são digitais. Leia pela sua biblioteca, direto no navegador.</p>
          </div>
        </div>

        <aside className="restored-commerce-aside">
          <section className="commerce-summary" aria-labelledby="cart-summary-heading">
            <h2 id="cart-summary-heading">Resumo do pedido</h2>
            <dl className="commerce-summary-lines">
              <div>
                <dt>
                  Subtotal · {list.length} {list.length === 1 ? 'livro' : 'livros'}
                </dt>
                <dd>{money(total)}</dd>
              </div>
            </dl>
            <div className="commerce-summary-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            {list.length > 0 && (
              <p className="commerce-payment-hint">
                À vista no Pix ou {paymentDescription(installments(total, 3))} sem juros
              </p>
            )}
            <div className="commerce-summary-actions">
              {list.length ? (
                <Button asChild className="commerce-primary-button">
                  <Link href={state.signedIn ? '/checkout' : '/entrar?voltar=/checkout'}>
                    Finalizar compra <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button disabled className="commerce-primary-button">
                  Finalizar compra <ArrowRight size={17} aria-hidden="true" />
                </Button>
              )}
              <Button asChild variant="outline" className="commerce-secondary-button">
                <Link href="/">Continuar comprando</Link>
              </Button>
            </div>
            <SimulationCaption />
          </section>
          <LibraryNote />
        </aside>
        {!!suggestions.length && (
          <section className="cart-more-stories" aria-labelledby="more-stories-heading">
            <h2 id="more-stories-heading">Mais uma história para sua lista?</h2>
            {suggestions.map((book) => (
              <article className="cart-suggestion" key={book.id}>
                <Link
                  href={'/livros/' + book.id}
                  className="cart-suggestion-cover"
                  aria-label={'Ver ' + book.title}
                >
                  <BookCover book={book} className="commerce-book-cover" />
                </Link>
                <div className="cart-suggestion-copy">
                  <Link href={'/livros/' + book.id}>
                    <h3>{book.title}</h3>
                  </Link>
                  <p>
                    {book.author} <span aria-hidden="true">·</span> {money(book.price)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="commerce-secondary-button"
                  onClick={() => addBook(book.id)}
                  aria-label={'Adicionar ' + book.title + ' ao carrinho'}
                >
                  <Plus size={14} aria-hidden="true" />
                  Adicionar
                </Button>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  )
}

export function Checkout() {
  const { state, setState, ready, notify } = useStore()
  const router = useRouter()
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [parts, setParts] = useState(3)
  const [status, setStatus] = useState<'idle' | 'busy' | 'declined'>('idle')
  const [outcome, setOutcome] = useState('approved')
  const lock = useRef(false)
  const active = useRef(true)
  const latest = useRef(state)
  latest.current = state
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const list = state.cart.flatMap((id) => {
    const book = bookById(id)
    return book ? [book] : []
  })
  const total = list.reduce((sum, book) => sum + book.price, 0)

  if (!ready)
    return <div className="page restored-checkout skeleton" aria-label="Carregando pagamento" />

  if (!list.length)
    return (
      <main className="page restored-checkout" id="main">
        <section className="checkout-empty-panel commerce-empty-state">
          <ShoppingBag size={36} strokeWidth={1.4} aria-hidden="true" />
          <h1>Nenhum livro para comprar</h1>
          <p>Escolha sua próxima leitura no catálogo para continuar.</p>
          <Button asChild className="commerce-primary-button">
            <Link href="/">Voltar ao catálogo</Link>
          </Button>
        </section>
      </main>
    )

  async function pay() {
    if (lock.current) return
    lock.current = true
    const confirmedCart = state.cart.join(',')
    setStatus('busy')
    await new Promise((resolve) => setTimeout(resolve, 550))
    if (!active.current) return
    if (!latest.current.signedIn || latest.current.cart.join(',') !== confirmedCart) {
      lock.current = false
      setStatus('idle')
      notify('O carrinho mudou. Confira os itens antes de confirmar novamente.')
      return
    }
    if (outcome === 'declined') {
      setStatus('declined')
      lock.current = false
      return
    }
    setState((current) => purchase(current, method, parts))
    notify('Compra simulada aprovada. Seus livros já estão na biblioteca.')
    router.replace('/pedidos?aprovado=1')
  }

  return (
    <main className="page restored-checkout" id="main">
      <nav className="restored-commerce-breadcrumb" aria-label="Localização">
        <Link href="/carrinho">
          <ArrowLeft size={14} aria-hidden="true" />
          Voltar ao carrinho
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Pagamento</span>
      </nav>
      <div className="restored-commerce-heading">
        <div>
          <h1>Finalizar compra</h1>
          <p>Só mais um passo para sua próxima leitura.</p>
        </div>
        <CommerceSteps current={1} />
      </div>

      <div className="restored-commerce-grid">
        <section className="checkout-payment-panel" aria-labelledby="payment-heading">
          <h2 id="payment-heading">Como você prefere pagar?</h2>
          <p className="checkout-payment-intro">Escolha uma opção para simular sua compra.</p>
          <fieldset className="checkout-payment-options" disabled={status === 'busy'}>
            <legend className="sr-only">Forma de pagamento</legend>
            <label
              className={
                method === 'pix' ? 'checkout-pay-option is-selected' : 'checkout-pay-option'
              }
            >
              <input
                type="radio"
                name="method"
                value="pix"
                checked={method === 'pix'}
                onChange={() => setMethod('pix')}
              />
              <QrCode size={22} aria-hidden="true" />
              <span>
                <strong>Pix</strong>
                <small>À vista</small>
              </span>
            </label>
            <label
              className={
                method === 'card' ? 'checkout-pay-option is-selected' : 'checkout-pay-option'
              }
            >
              <input
                type="radio"
                name="method"
                value="card"
                checked={method === 'card'}
                onChange={() => setMethod('card')}
              />
              <CreditCard size={22} aria-hidden="true" />
              <span>
                <strong>Cartão</strong>
                <small>Até 3x sem juros</small>
              </span>
            </label>
          </fieldset>

          {method === 'card' ? (
            <label className="checkout-field checkout-installments">
              Parcelamento sem juros
              <select
                value={parts}
                onChange={(event) => setParts(Number(event.target.value))}
                disabled={status === 'busy'}
              >
                {[1, 2, 3].map((count) => (
                  <option key={count} value={count}>
                    {count === 1
                      ? `À vista · ${money(total)}`
                      : paymentDescription(installments(total, count)) + ' sem juros'}
                  </option>
                ))}
              </select>
              <small>O total permanece o mesmo em qualquer opção.</small>
            </label>
          ) : (
            <p className="checkout-method-caption">
              Pagamento à vista de <strong>{money(total)}</strong> pelo valor total do pedido.
            </p>
          )}

          <div className="checkout-chosen-books">
            <h3>Você está levando</h3>
            {list.map((book) => (
              <div className="checkout-chosen-book" key={book.id}>
                <BookCover book={book} className="commerce-book-cover" />
                <div>
                  <p>{book.title}</p>
                  <small>
                    {book.author} · {book.format}
                  </small>
                </div>
                <span>{money(book.price)}</span>
              </div>
            ))}
          </div>

          <div className="checkout-simulation">
            <div className="checkout-simulation-copy">
              <h3>Uma compra de teste</h3>
              <p>Experimente a aprovação ou a recusa, sem informar dados de pagamento.</p>
            </div>
            <label className="checkout-field">
              Resultado da simulação
              <select
                value={outcome}
                onChange={(event) => {
                  setOutcome(event.target.value)
                  if (status === 'declined') setStatus('idle')
                }}
                disabled={status === 'busy'}
              >
                <option value="approved">Aprovado</option>
                <option value="declined">Recusado</option>
              </select>
            </label>
          </div>
          {status === 'declined' && (
            <div role="alert" className="checkout-declined">
              <CircleAlert size={21} aria-hidden="true" />
              <div>
                <h3>Pagamento simulado recusado.</h3>
                <p>Seus livros continuam no carrinho. Escolha “Aprovado” para tentar novamente.</p>
              </div>
            </div>
          )}
        </section>

        <aside className="restored-commerce-aside">
          <section className="commerce-summary" aria-labelledby="checkout-summary-heading">
            <h2 id="checkout-summary-heading">Resumo do pedido</h2>
            <dl className="commerce-summary-lines">
              <div>
                <dt>
                  Subtotal · {list.length} {list.length === 1 ? 'livro' : 'livros'}
                </dt>
                <dd>{money(total)}</dd>
              </div>
              <div>
                <dt>Pagamento</dt>
                <dd>{method === 'pix' ? 'Pix' : 'Cartão'}</dd>
              </div>
            </dl>
            <div className="commerce-summary-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            <p className="commerce-payment-hint">
              {method === 'pix'
                ? 'À vista no Pix'
                : paymentDescription(installments(total, parts)) + ' sem juros'}
            </p>
            {method === 'card' && parts > 1 && (
              <ol className="checkout-payment-schedule" aria-label="Valores das parcelas">
                {installments(total, parts).map((amount, index) => (
                  <li key={index}>
                    <span>{index + 1}ª parcela</span>
                    <span>{money(amount)}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="commerce-summary-actions">
              <Button
                className="commerce-primary-button"
                disabled={status === 'busy'}
                onClick={pay}
                aria-busy={status === 'busy'}
              >
                {status === 'busy' ? (
                  <>
                    <LoaderCircle className="checkout-loading-icon" size={17} aria-hidden="true" />
                    Simulando pagamento…
                  </>
                ) : (
                  <>
                    Confirmar compra simulada <ArrowRight size={17} aria-hidden="true" />
                  </>
                )}
              </Button>
              <Button asChild variant="outline" className="commerce-secondary-button">
                <Link href="/carrinho">Voltar ao carrinho</Link>
              </Button>
            </div>
            <SimulationCaption />
          </section>
          <LibraryNote />
        </aside>
      </div>
    </main>
  )
}

export function Orders({ approved = false }: { approved?: boolean }) {
  const { state, ready } = useStore()
  const receipt = approved ? state.orders[0] : undefined
  const OrderHeading = receipt ? 'h3' : 'h2'

  if (!ready)
    return <div className="page restored-orders skeleton" aria-label="Carregando pedidos" />

  return (
    <main className="page restored-orders" id="main">
      <nav className="restored-commerce-breadcrumb" aria-label="Localização">
        <Link href="/">Catálogo</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Meus pedidos</span>
      </nav>

      {receipt && (
        <>
          <div className="order-confirmation-steps">
            <CommerceSteps current={2} />
          </div>
          <section className="order-receipt" aria-labelledby="receipt-heading">
            <div className="order-receipt-icon">
              <Check size={26} strokeWidth={1.6} aria-hidden="true" />
            </div>
            <h1 id="receipt-heading">Seus próximos livros já estão aqui</h1>
            <p>Compra simulada aprovada. Sua próxima leitura pode começar.</p>
            <dl className="order-receipt-details">
              <div>
                <dt>Pedido</dt>
                <dd>#{receipt.id.slice(0, 8).toUpperCase()}</dd>
              </div>
              <div>
                <dt>Livros na sua biblioteca</dt>
                <dd>{receipt.items.length}</dd>
              </div>
              <div>
                <dt>Pagamento</dt>
                <dd>{receipt.method === 'pix' ? 'Pix à vista' : 'Cartão'}</dd>
              </div>
              {receipt.method === 'card' && (
                <div>
                  <dt>Condição</dt>
                  <dd>{paymentDescription(receipt.payments)} sem juros</dd>
                </div>
              )}
              <div className="receipt-total">
                <dt>Total</dt>
                <dd>{money(receipt.total)}</dd>
              </div>
            </dl>
            <Button asChild className="commerce-primary-button">
              <Link href="/biblioteca">
                <BookOpen size={18} aria-hidden="true" />
                Ir para meus livros
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </Button>
            <Link href="/" className="order-receipt-browse">
              Continuar explorando
            </Link>
          </section>
        </>
      )}

      <div className="restored-commerce-heading orders-page-heading">
        <div>
          {receipt ? <h2>Meus pedidos</h2> : <h1>Meus pedidos</h1>}
          <p>As histórias que agora fazem parte da sua biblioteca.</p>
        </div>
        {!!state.orders.length && (
          <span className="orders-total-count">
            {state.orders.length} {state.orders.length === 1 ? 'pedido' : 'pedidos'}
          </span>
        )}
      </div>

      {!state.orders.length ? (
        <section className="orders-empty-panel commerce-empty-state">
          <ShoppingBag size={36} strokeWidth={1.4} aria-hidden="true" />
          <h2>Ainda não há pedidos</h2>
          <p>Explore o catálogo e escolha a próxima história para sua biblioteca.</p>
          <Button asChild className="commerce-primary-button">
            <Link href="/">
              Explorar catálogo <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Button>
          <Link className="orders-empty-library" href="/biblioteca">
            Ver minha biblioteca
          </Link>
        </section>
      ) : (
        <div className="orders-restored-list">
          {state.orders.map((order) => (
            <article className="orders-restored-entry" key={order.id}>
              <header className="orders-entry-heading">
                <div>
                  <OrderHeading>Pedido #{order.id.slice(0, 8).toUpperCase()}</OrderHeading>
                  <span className="orders-paid-status">
                    <Check size={13} aria-hidden="true" />
                    Aprovado · simulado
                  </span>
                </div>
                <time dateTime={order.createdAt}>
                  {new Date(order.createdAt).toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </time>
              </header>
              <div className="orders-entry-books">
                {order.items.map((id) => {
                  const book = bookById(id)
                  if (!book) return null
                  return (
                    <Link
                      key={id}
                      href={'/biblioteca/' + id}
                      aria-label={'Ler ' + book.title}
                      className="orders-entry-book"
                    >
                      <BookCover book={book} className="commerce-book-cover" />
                      <span className="orders-book-copy">
                        <strong>{book.title}</strong>
                        <span>{book.author}</span>
                        <small>
                          Abrir na biblioteca <ArrowRight size={12} aria-hidden="true" />
                        </small>
                      </span>
                    </Link>
                  )
                })}
              </div>
              <footer className="orders-entry-footer">
                <div className="orders-payment-detail">
                  {order.method === 'pix' ? (
                    <QrCode size={20} aria-hidden="true" />
                  ) : (
                    <CreditCard size={20} aria-hidden="true" />
                  )}
                  <div>
                    <p>
                      {order.method === 'pix'
                        ? 'Pix à vista'
                        : `Cartão · ${order.payments.length}x sem juros`}
                    </p>
                    {order.method === 'card' && <small>{paymentDescription(order.payments)}</small>}
                  </div>
                </div>
                <div className="orders-entry-total">
                  <span>Total do pedido</span>
                  <strong>{money(order.total)}</strong>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
