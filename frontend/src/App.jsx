import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Heart,
  Leaf,
  Menu,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react'

const API_ORIGIN = (
  import.meta.env.VITE_API_URL ||
  'https://e-commerce-project-0ys7.onrender.com'
).replace(/\/+$/, '')

const API_ROOT = `${API_ORIGIN}/api/v1`
const CATEGORY_SEEDS = [
  { id: 1, name: 'Electronics', description: 'Useful tech, thoughtfully picked' },
  { id: 2, name: 'Fashion', description: 'Everyday pieces with a point of view' },
  { id: 3, name: 'Home Appliances', description: 'Small upgrades, better routines' },
  { id: 4, name: 'Books', description: 'Ideas worth keeping close' },
]

const FALLBACK_PRODUCTS = [
  { id: 1, name: 'Everyday smartphone', category: 1, price: '213.80', stock: 18, description: 'A crisp display, a camera ready for real life, and all-day battery in a clean, considered design.' },
  { id: 2, name: 'Studio laptop', category: 1, price: '846.00', stock: 7, description: 'A beautifully balanced everyday laptop for focused work, long-form thinking, and everything between.' },
  { id: 3, name: 'Wireless headphones', category: 1, price: '144.57', stock: 24, description: 'Rich, detailed sound with a comfortable fit made for the long way home.' },
  { id: 4, name: 'Field watch', category: 1, price: '189.00', stock: 12, description: 'A precise, pared-back watch with a durable case and an easy everyday strap.' },
  { id: 5, name: 'Weekend sneakers', category: 2, price: '98.00', stock: 15, description: 'A soft step and a strong silhouette. Made to go wherever the day takes you.' },
  { id: 6, name: 'Carry-all leather bag', category: 2, price: '128.00', stock: 9, description: 'A versatile daily bag with room for the essentials and a little more.' },
  { id: 7, name: 'Arc table lamp', category: 3, price: '74.00', stock: 11, description: 'Warm, useful light with a sculptural shape that feels at home anywhere.' },
  { id: 8, name: 'The quiet living room', category: 4, price: '24.00', stock: 31, description: 'A thoughtful guide to making more room for the things that matter.' },
  { id: 9, name: 'Stoneware pour-over set', category: 3, price: '46.00', stock: 20, description: 'An easy morning ritual, made with tactile glazed stoneware.' },
  { id: 10, name: 'Weekend layers', category: 2, price: '86.00', stock: 13, description: 'An easy layer in a natural-feel fabric, designed to be worn on repeat.' },
]

const IMAGE_SETS = {
  electronics: [
    'photo-1511707171634-5f897ff02aa9',
    'photo-1496181133206-80ce9b88a853',
    'photo-1505740420928-5e560c06d30e',
    'photo-1523275335684-37898b6baf30',
  ],
  fashion: [
    'photo-1542291026-7eec264c27ff',
    'photo-1548036328-c9fa89d128fa',
    'photo-1529139574466-a303027c1d8b',
  ],
  home: [
    'photo-1507473885765-e6ed057f782c',
    'photo-1555041469-a586c61ea9bc',
    'photo-1494438639946-1ebd1d20bf85',
  ],
  books: [
    'photo-1544947950-fa07a98d237f',
    'photo-1512820790803-83ca734da794',
  ],
}

const imageUrl = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`
const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(value) || 0)
const slugify = (value) => String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function productImage(product, categories) {
  const uploaded = product.images?.[0]?.image || product.image
  if (uploaded) {
    if (/^https?:\/\//i.test(uploaded)) return uploaded
    return `${API_ORIGIN}${uploaded.startsWith('/') ? uploaded : `/media/${uploaded}`}`
  }
  const categoryName = categories.find((category) => String(category.id) === String(product.category))?.name?.toLowerCase() || ''
  const group = categoryName.includes('fashion') ? IMAGE_SETS.fashion
    : categoryName.includes('home') ? IMAGE_SETS.home
      : categoryName.includes('book') ? IMAGE_SETS.books
        : IMAGE_SETS.electronics
  const index = Math.abs(Number(product.id) || 0) % group.length
  return imageUrl(group[index])
}

async function apiRequest(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (options.token) headers.Authorization = `JWT ${options.token}`
  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail || data?.non_field_errors?.[0] || 'Something went wrong. Please try again.'
    throw new Error(detail)
  }
  return data
}

function App() {
  const [categories, setCategories] = useState(CATEGORY_SEEDS)
  const [products, setProducts] = useState(FALLBACK_PRODUCTS)
  const [usingDemoData, setUsingDemoData] = useState(false)
  const [loading, setLoading] = useState(true)
  const [nextPage, setNextPage] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [pathname, setPathname] = useState(() => window.location.pathname)
  const pathSegments = pathname.split('/').filter(Boolean)
  const routeCategory = categories.find((category) => slugify(category.name) === pathSegments[0])
  const activeCategory = routeCategory ? String(routeCategory.id) : 'all'
  const routeProductId = routeCategory ? Number(pathSegments[1]?.match(/^(\d+)/)?.[1]) || null : null
  const isAddToBagRoute = pathSegments.includes('addtobag')
  const isCheckoutRoute = pathSegments.includes('checkout')
  const placeOrderIndex = pathSegments.indexOf('placeorder')
  const placeOrderId = placeOrderIndex >= 0 ? pathSegments[placeOrderIndex + 1] : null
  const [sort, setSort] = useState('featured')
  const [cart, setCart] = useState(() => readStorage('phimart-cart', []))
  const [favorites, setFavorites] = useState(() => readStorage('phimart-favorites', []))
  const [cartOpen, setCartOpen] = useState(false)
  const [guestCheckoutOpen, setGuestCheckoutOpen] = useState(false)
  const [guestBusy, setGuestBusy] = useState(false)
  const [guestError, setGuestError] = useState('')
  const [guestForm, setGuestForm] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    shipping_address: '',
  })
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authForm, setAuthForm] = useState({ email: '', password: '', first_name: '', last_name: '' })
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('phimart-token') || '')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [toast, setToast] = useState('')
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutAfterAuth, setCheckoutAfterAuth] = useState(false)

  useEffect(() => {
    localStorage.setItem('phimart-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('phimart-favorites', JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    function syncPathname() {
      setPathname(window.location.pathname)
    }
    window.addEventListener('popstate', syncPathname)
    return () => window.removeEventListener('popstate', syncPathname)
  }, [])

  useEffect(() => {
    const categoryId = new URLSearchParams(window.location.search).get('category_id')
    if (pathname !== '/' || !categoryId) return
    const category = categories.find((item) => String(item.id) === categoryId)
    if (category) navigatePath(`/${slugify(category.name)}`, true)
  }, [categories, pathname])

  useEffect(() => {
    const isPlaceOrderRoute = pathSegments.includes('placeorder')
    setCartOpen(isAddToBagRoute && !isCheckoutRoute && !isPlaceOrderRoute)
    setGuestCheckoutOpen(isCheckoutRoute && !isPlaceOrderRoute)
    if (placeOrderId) {
      setToast(`Order received · ${placeOrderId.slice(0, 8)} · payment pending`)
    }
  }, [pathname])

  useEffect(() => {
    if (!routeProductId || isAddToBagRoute || isCheckoutRoute || placeOrderId) {
      setSelectedProduct(null)
      return undefined
    }
    const product = products.find((item) => String(item.id) === String(routeProductId))
    if (product) {
      setSelectedProduct(product)
      return undefined
    }
    let active = true
    fetch(`${API_ROOT}/products/${routeProductId}/`)
      .then((response) => {
        if (!response.ok) throw new Error('Product unavailable')
        return response.json()
      })
      .then((data) => { if (active) setSelectedProduct(data) })
      .catch(() => { if (active) navigatePath('/') })
    return () => { active = false }
  }, [isAddToBagRoute, isCheckoutRoute, placeOrderId, products, routeProductId])

  useEffect(() => {
    let mounted = true
    fetch(`${API_ROOT}/categories/`)
      .then((response) => {
        if (!response.ok) throw new Error('Categories unavailable')
        return response.json()
      })
      .then((data) => {
        if (mounted && Array.isArray(data) && data.length) setCategories(data)
      })
      .catch(() => {})
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    let mounted = true
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (deferredSearch.trim()) params.set('search', deferredSearch.trim())
    if (activeCategory !== 'all') params.set('category_id', activeCategory)
    if (sort === 'price-low') params.set('ordering', 'price')
    if (sort === 'price-high') params.set('ordering', '-price')

    setLoading(true)
    fetch(`${API_ROOT}/products/?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Catalog unavailable')
        return response.json()
      })
      .then((payload) => {
        const results = Array.isArray(payload) ? payload : payload.results
        if (!Array.isArray(results)) throw new Error('Unexpected catalog response')
        if (mounted) {
          setProducts(results)
          setNextPage(payload.next ? new URL(payload.next, window.location.origin).searchParams.get('page') : null)
          setUsingDemoData(false)
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        if (mounted) {
          setProducts(FALLBACK_PRODUCTS)
          setNextPage(null)
          setUsingDemoData(true)
        }
      })
      .finally(() => { if (mounted) setLoading(false) })

    return () => {
      mounted = false
      controller.abort()
    }
  }, [activeCategory, deferredSearch, sort])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (cartOpen || guestCheckoutOpen || selectedProduct) {
          window.history.back()
        }
        setAuthOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cartOpen, guestCheckoutOpen, selectedProduct])

  const visibleProducts = useMemo(() => {
    let result = [...products]
    if (usingDemoData) {
      if (activeCategory !== 'all') result = result.filter((product) => String(product.category) === String(activeCategory))
      const query = deferredSearch.trim().toLowerCase()
      if (query) result = result.filter((product) => `${product.name} ${product.description}`.toLowerCase().includes(query))
      if (sort === 'price-low') result.sort((a, b) => Number(a.price) - Number(b.price))
      if (sort === 'price-high') result.sort((a, b) => Number(b.price) - Number(a.price))
    }
    return result
  }, [activeCategory, deferredSearch, products, sort, usingDemoData])

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = cart.reduce((total, item) => total + Number(item.product.price) * item.quantity, 0)

  function navigatePath(nextPath, replace = false) {
    if (window.location.pathname !== nextPath || window.location.search) {
      window.history[replace ? 'replaceState' : 'pushState']({}, '', nextPath)
      setPathname(nextPath)
    }
  }

  function productPath(product) {
    const category = categories.find((item) => String(item.id) === String(product.category))
    return `/${slugify(category?.name || 'products')}/${product.id}-${slugify(product.name)}`
  }

  function closeBag() {
    setCartOpen(false)
    const actionIndex = pathSegments.indexOf('addtobag')
    if (actionIndex >= 0) {
      navigatePath(`/${pathSegments.slice(0, actionIndex).join('/')}` || '/')
    }
  }

  function openBag() {
    const lastProduct = cart.at(-1)?.product
    navigatePath(lastProduct ? `${productPath(lastProduct)}/addtobag` : '/addtobag')
    setCartOpen(true)
  }

  function closeGuestCheckout() {
    setGuestCheckoutOpen(false)
    const checkoutIndex = pathSegments.indexOf('checkout')
    if (checkoutIndex >= 0) {
      const bagPath = `/${pathSegments.slice(0, checkoutIndex).join('/')}`
      navigatePath(bagPath === '/' ? '/addtobag' : bagPath)
    }
  }

  function moveToPlaceOrder(orderId) {
    const bagIndex = pathSegments.indexOf('addtobag')
    const basePath = bagIndex >= 0 ? `/${pathSegments.slice(0, bagIndex).join('/')}` : ''
    navigatePath(`${basePath}/addtobag/checkout/placeorder/${orderId}`)
  }

  function addToCart(product) {
    setCart((current) => {
      const found = current.find((item) => item.product.id === product.id)
      return found
        ? current.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { product, quantity: 1 }]
    })
    setSelectedProduct(null)
    navigatePath(`${productPath(product)}/addtobag`)
    setCartOpen(true)
    setGuestCheckoutOpen(false)
    setToast(`${product.name} added to your bag`)
  }

  function changeQuantity(productId, delta) {
    setCart((current) => current
      .map((item) => item.product.id === productId ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0))
  }

  function toggleFavorite(productId) {
    setFavorites((current) => current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId])
  }

  async function loadMore() {
    if (!nextPage || loadingMore) return
    const params = new URLSearchParams({ page: nextPage })
    if (deferredSearch.trim()) params.set('search', deferredSearch.trim())
    if (activeCategory !== 'all') params.set('category_id', activeCategory)
    if (sort === 'price-low') params.set('ordering', 'price')
    if (sort === 'price-high') params.set('ordering', '-price')
    setLoadingMore(true)
    try {
      const response = await fetch(`${API_ROOT}/products/?${params.toString()}`)
      if (!response.ok) throw new Error('Could not load more products')
      const payload = await response.json()
      const results = Array.isArray(payload) ? payload : payload.results
      setProducts((current) => [...current, ...results])
      setNextPage(payload.next ? new URL(payload.next, window.location.origin).searchParams.get('page') : null)
    } catch (error) {
      setToast(error.message)
    } finally {
      setLoadingMore(false)
    }
  }

  async function completeCheckout(token) {
    if (!cart.length) return
    if (usingDemoData) {
      setToast('Connect the PhiMart API to place this order')
      return
    }
    setCheckoutBusy(true)
    try {
      let cartId = localStorage.getItem('phimart-cart-id')
      if (!cartId) {
        const remoteCart = await apiRequest('/carts/', { method: 'POST', body: {}, token })
        cartId = remoteCart.id
        localStorage.setItem('phimart-cart-id', cartId)
      }
      for (const item of cart) {
        await apiRequest(`/carts/${cartId}/items/`, {
          method: 'POST',
          body: { product_id: item.product.id, quantity: item.quantity },
          token,
        })
      }
      const order = await apiRequest('/orders/', {
        method: 'POST',
        body: { cart_id: cartId },
        token,
      })
      setCart([])
      localStorage.removeItem('phimart-cart-id')
      setCartOpen(false)
      moveToPlaceOrder(order.id)
      setToast(`Order placed · ${String(order.id).slice(0, 8)} · payment pending`)
    } catch (error) {
      setToast(error.message)
    } finally {
      setCheckoutBusy(false)
    }
  }

  async function submitGuestCheckout(event) {
    event.preventDefault()
    setGuestError('')
    setGuestBusy(true)
    try {
      const order = await apiRequest('/orders/', {
        method: 'POST',
        body: {
          ...guestForm,
          items: cart.map(({ product, quantity }) => ({
            product_id: product.id,
            quantity,
          })),
        },
      })
      setCart([])
      setGuestCheckoutOpen(false)
      localStorage.removeItem('phimart-cart-id')
      moveToPlaceOrder(order.id)
      setToast(`Order received · ${String(order.id).slice(0, 8)} · payment pending`)
    } catch (error) {
      setGuestError(error.message)
    } finally {
      setGuestBusy(false)
    }
  }

  async function submitAuth(event) {
    event.preventDefault()
    setAuthError('')
    setAuthBusy(true)
    try {
      if (authMode === 'register') {
        await apiRequest('/auth/users/', { method: 'POST', body: authForm })
      }
      const tokenData = await apiRequest('/auth/jwt/create/', {
        method: 'POST',
        body: { email: authForm.email, password: authForm.password },
      })
      const token = tokenData.access
      localStorage.setItem('phimart-token', token)
      setAccessToken(token)
      setAuthOpen(false)
      setToast(authMode === 'register' ? 'Your account is ready' : 'Welcome back')
      if (checkoutAfterAuth) {
        setCheckoutAfterAuth(false)
        await completeCheckout(token)
      }
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthBusy(false)
    }
  }

  function handleCheckout() {
    if (!cart.length) return
    if (usingDemoData) {
      setToast('Connect the PhiMart API to place this order')
      return
    }
    const basePath = pathname.replace(/\/+$/, '')
    const bagPath = basePath.includes('/addtobag')
      ? basePath
      : `${basePath}/addtobag`
    navigatePath(`${bagPath}/checkout`)
    setCartOpen(false)
    if (!accessToken) {
      setGuestError('')
      setGuestCheckoutOpen(true)
      return
    }
    completeCheckout(accessToken)
  }

  function handleAccount() {
    if (accessToken) {
      localStorage.removeItem('phimart-token')
      setAccessToken('')
      setToast('You have signed out')
      return
    }
    setAuthMode('login')
    setAuthOpen(true)
  }

  function selectCategory(categoryId) {
    const category = categories.find((item) => String(item.id) === String(categoryId))
    navigatePath(category ? `/${slugify(category.name)}` : '/')
    setSelectedProduct(null)
    setCartOpen(false)
    setGuestCheckoutOpen(false)
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openProduct(product) {
    setSelectedProduct(product)
    navigatePath(productPath(product))
  }

  function closeProduct() {
    setSelectedProduct(null)
    navigatePath(routeCategory ? `/${slugify(routeCategory.name)}` : '/')
  }

  function scrollToSection(event, sectionId) {
    event.preventDefault()
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="storefront">
      <div className="announcement">
        <span>Small joys, delivered free over $75</span>
        <span className="announcement__right">A little more thoughtful. A lot more you.</span>
      </div>

      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => scrollToSection(event, 'top')} aria-label="PhiMart home">
          <span className="brand__mark">φ</span>
          <span>phi<span className="brand__light">mart</span></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="/" onClick={(event) => scrollToSection(event, 'shop')}>Shop all</a>
          <a href="/" onClick={(event) => { event.preventDefault(); selectCategory('2') }}>Style</a>
          <a href="/" onClick={(event) => { event.preventDefault(); selectCategory('3') }}>Home</a>
          <a href="/" onClick={(event) => scrollToSection(event, 'story')}>Our point of view</a>
        </nav>
        <label className="header-search">
          <Search size={17} strokeWidth={1.8} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search good things" aria-label="Search products" />
          <kbd>⌘ K</kbd>
        </label>
        <div className="header-actions">
          <button className="bag-button" onClick={openBag} aria-label={`Open bag, ${cartCount} items`}>
            <ShoppingBag size={19} strokeWidth={1.7} />
            <span className="bag-button__label">Bag</span>
            <span className="bag-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-label="PhiMart collection">
          <div className="hero__shade" />
          <div className="hero__inner">
            <div className="hero__copy">
              <span className="eyebrow hero__eyebrow"><Sparkles size={14} /> THE EVERYDAY EDIT</span>
              <h1>Good things.<br /><em>Better</em> everyday.</h1>
              <p>Thoughtful finds for the way you live now. A little less ordinary, a lot more considered.</p>
              <button className="button button--lime" onClick={() => selectCategory('all')}>
                Explore the edit <ArrowRight size={17} />
              </button>
              <div className="hero__note"><span className="hero__note-dot" /> Curated with care, chosen to last</div>
            </div>
            <div className="hero__stamp" aria-hidden="true"><span>GOOD<br />FINDS</span><span className="hero__stamp-star">✳</span></div>
          </div>
          <div className="hero__index"><span>01</span><span className="hero__index-line" /><span>THE NEW EVERYDAY</span></div>
        </section>

        <section className="service-strip" aria-label="Shopping benefits">
          <div className="service-item"><Truck size={19} /><span>Free delivery over $75</span></div>
          <div className="service-item"><BadgeCheck size={19} /><span>Good quality, no guesswork</span></div>
          <div className="service-item"><Leaf size={19} /><span>Thoughtful by design</span></div>
          <div className="service-item"><ShieldCheck size={19} /><span>Easy, secure checkout</span></div>
        </section>

        <section className="category-section content-width" aria-labelledby="category-title">
          <div className="section-heading section-heading--compact">
            <div><span className="eyebrow">A GOOD PLACE TO START</span><h2 id="category-title">Find your kind of good.</h2></div>
            <button className="text-link" onClick={() => selectCategory('all')}>View everything <ArrowUpRight size={16} /></button>
          </div>
          <div className="category-grid">
            {categories.map((category, index) => {
              const categoryImages = [IMAGE_SETS.electronics[0], IMAGE_SETS.fashion[1], IMAGE_SETS.home[0], IMAGE_SETS.books[0]]
              return (
                <button className={`category-tile category-tile--${index + 1}`} key={category.id} onClick={() => selectCategory(String(category.id))}>
                  <span className="category-tile__image"><img src={imageUrl(categoryImages[index % categoryImages.length])} alt="" loading="lazy" /></span>
                  <span className="category-tile__copy"><span>{category.name}</span><ArrowUpRight size={16} /></span>
                  <span className="category-tile__description">{category.description || `${category.product_count || 0} considered finds`}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="shop-section" id="shop" aria-labelledby="shop-title">
          <div className="content-width">
            <div className="section-heading shop-heading">
              <div>
                <span className="eyebrow">THE PHIMART EDIT <span className="eyebrow-dot" /></span>
                <h2 id="shop-title">Good finds, right this way.</h2>
                <p className="section-subtitle">Useful, lovely, and made to earn their place.</p>
              </div>
              <label className="sort-control">
                <ArrowDownUp size={16} />
                <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
                <ChevronDown size={15} />
              </label>
            </div>

            <div className="catalog-toolbar">
              <div className="category-tabs" role="group" aria-label="Filter by category">
                <button className={activeCategory === 'all' ? 'category-tab is-active' : 'category-tab'} onClick={() => selectCategory('all')}>Everything</button>
                {categories.map((category) => (
                  <button className={String(activeCategory) === String(category.id) ? 'category-tab is-active' : 'category-tab'} key={category.id} onClick={() => selectCategory(String(category.id))}>{category.name}</button>
                ))}
              </div>
              <div className="result-count">
                {usingDemoData && <span className="demo-indicator"><span /> Demo catalog</span>}
                <span>{loading ? 'Finding your edit…' : `${visibleProducts.length} finds`}</span>
              </div>
            </div>

            {loading ? (
              <div className="product-grid" aria-label="Loading products">
                {Array.from({ length: 8 }, (_, index) => <div className="product-skeleton" key={index}><div /><span /><span /></div>)}
              </div>
            ) : visibleProducts.length ? (
              <>
              <div className="product-grid">
                {visibleProducts.map((product, index) => {
                  const category = categories.find((item) => String(item.id) === String(product.category))
                  const favorite = favorites.includes(product.id)
                  return (
                    <article className="product-card" key={product.id} style={{ '--card-index': index }}>
                      <div className="product-card__visual">
                        <button className="product-card__image" onClick={() => openProduct(product)} aria-label={`View ${product.name}`}>
                          <img src={productImage(product, categories)} alt={product.name} loading={index < 4 ? 'eager' : 'lazy'} />
                        </button>
                        {index === 0 && <span className="product-badge">THE GOOD PICK</span>}
                        <button className={favorite ? 'favorite-button is-favorite' : 'favorite-button'} onClick={() => toggleFavorite(product.id)} aria-label={favorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}>
                          <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
                        </button>
                        <button className="quick-add" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}><Plus size={19} /><span>Add to bag</span></button>
                      </div>
                      <div className="product-card__meta"><span>{category?.name || 'PhiMart selection'}</span><span className="product-card__stock">{product.stock > 0 ? 'In stock' : 'Sold out'}</span></div>
                      <button className="product-card__title" onClick={() => openProduct(product)}>{product.name}</button>
                      <div className="product-card__bottom"><span className="product-price">{money(product.price)}</span><button className="mobile-add" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}><ShoppingBag size={17} /></button></div>
                    </article>
                  )
                })}
              </div>
              {nextPage && !usingDemoData && <div className="load-more"><button className="button button--dark" onClick={loadMore} disabled={loadingMore}>{loadingMore ? 'Finding more…' : 'Load more finds'} <ArrowRight size={16} /></button></div>}
              </>
            ) : (
              <div className="empty-state"><Search size={24} /><h3>No finds this time.</h3><p>Try a different search or open up your filters.</p><button className="text-link" onClick={() => { setSearch(''); selectCategory('all') }}>Clear filters <ArrowRight size={16} /></button></div>
            )}
          </div>
        </section>

        <section className="story-section" id="story">
          <div className="story-image"><img src={imageUrl('photo-1494438639946-1ebd1d20bf85')} alt="A thoughtful, lived-in home with considered everyday objects" loading="lazy" /></div>
          <div className="story-copy">
            <span className="eyebrow">A SMALLER, BETTER WAY TO SHOP</span>
            <h2>Less, but<br /><em>much better.</em></h2>
            <p>We believe the things you bring home should make everyday life feel a little more like your own. So we look for useful details, honest materials, and the kind of quality you notice over time.</p>
            <a className="text-link" href="/" onClick={(event) => scrollToSection(event, 'shop')}>Meet your next favourite <ArrowRight size={16} /></a>
          </div>
          <span className="story-mark" aria-hidden="true">φ</span>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main content-width">
          <div className="footer-brand"><a className="brand brand--footer" href="/" onClick={(event) => scrollToSection(event, 'top')}><span className="brand__mark">φ</span><span>phi<span className="brand__light">mart</span></span></a><p>Good things for the everyday.</p></div>
          <div className="footer-note"><span className="eyebrow">STAY IN THE GOOD LOOP</span><p>New finds, useful ideas, and the occasional very good deal.</p><form onSubmit={(event) => { event.preventDefault(); setToast('Thanks for joining the good loop') }}><label className="newsletter-input"><input type="email" placeholder="Your email address" aria-label="Email address" required /><button type="submit" aria-label="Subscribe"><ArrowRight size={18} /></button></label></form></div>
          <div className="footer-links"><span className="eyebrow">THE DETAILS</span><a href="/" onClick={(event) => scrollToSection(event, 'shop')}>Shop all</a><a href="/" onClick={(event) => scrollToSection(event, 'story')}>Our story</a><button onClick={handleAccount}>{accessToken ? 'Sign out' : 'Your account'}</button></div>
        </div>
        <div className="footer-bottom content-width"><span>© 2026 PhiMart</span><span>Made for everyday living <span className="footer-heart">♥</span></span><a href="/" onClick={(event) => scrollToSection(event, 'top')}>Back to top ↑</a></div>
      </footer>

      {cartOpen && <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) closeBag() }}>
        <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <div className="drawer-heading"><div><span className="eyebrow">YOUR LITTLE COLLECTION</span><h2 id="cart-title">Your bag <span>({cartCount})</span></h2></div><button className="icon-button" onClick={closeBag} aria-label="Close bag"><X size={21} /></button></div>
          {cart.length ? <>
            <div className="cart-items">{cart.map(({ product, quantity }) => (
              <div className="cart-line" key={product.id}>
                <img src={productImage(product, categories)} alt="" />
                <div className="cart-line__info"><span className="cart-line__category">{categories.find((category) => String(category.id) === String(product.category))?.name || 'PhiMart selection'}</span><strong>{product.name}</strong><span>{money(product.price)}</span><div className="quantity-control"><button onClick={() => changeQuantity(product.id, -1)} aria-label={`Remove one ${product.name}`}><Minus size={13} /></button><span>{quantity}</span><button onClick={() => changeQuantity(product.id, 1)} aria-label={`Add one ${product.name}`}><Plus size={13} /></button></div></div>
                <button className="remove-line" onClick={() => setCart((current) => current.filter((item) => item.product.id !== product.id))} aria-label={`Remove ${product.name}`}><X size={16} /></button>
              </div>
            ))}</div>
            <div className="cart-summary"><div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><p>Shipping and any applicable taxes are calculated at checkout.</p><button className="button button--dark checkout-button" onClick={handleCheckout} disabled={checkoutBusy}>{checkoutBusy ? 'Placing your order…' : accessToken ? 'Place order' : 'Checkout as guest'} <ArrowRight size={17} /></button><span className="secure-note"><ShieldCheck size={15} /> Secure checkout · no account needed</span></div>
          </> : <div className="cart-empty"><span className="cart-empty__icon"><ShoppingBag size={27} /></span><h3>Your bag is taking a breather.</h3><p>When something feels just right, you’ll find it here.</p><button className="button button--dark" onClick={closeBag}>Keep exploring <ArrowRight size={16} /></button></div>}
        </aside>
      </div>}

      {guestCheckoutOpen && <div className="overlay overlay--center" onMouseDown={(event) => { if (event.target === event.currentTarget) closeGuestCheckout() }}>
        <section className="auth-modal guest-checkout-modal" role="dialog" aria-modal="true" aria-labelledby="guest-checkout-title">
          <button className="icon-button auth-close" onClick={closeGuestCheckout} aria-label="Close guest checkout"><X size={20} /></button>
          <span className="auth-mark"><ShoppingBag size={21} /></span>
          <span className="eyebrow">NO ACCOUNT NEEDED</span>
          <h2 id="guest-checkout-title">Where should we send it?</h2>
          <p>Share your delivery details and we’ll save your order. You can check out without signing in.</p>
          <form onSubmit={submitGuestCheckout} className="auth-form">
            <label>Full name<input value={guestForm.guest_name} onChange={(event) => setGuestForm({ ...guestForm, guest_name: event.target.value })} autoComplete="name" maxLength={150} required /></label>
            <label>Email address<input type="email" value={guestForm.guest_email} onChange={(event) => setGuestForm({ ...guestForm, guest_email: event.target.value })} autoComplete="email" required /></label>
            <label>Phone number<input type="tel" value={guestForm.guest_phone} onChange={(event) => setGuestForm({ ...guestForm, guest_phone: event.target.value })} autoComplete="tel" maxLength={32} required /></label>
            <label>Delivery address<textarea value={guestForm.shipping_address} onChange={(event) => setGuestForm({ ...guestForm, shipping_address: event.target.value })} autoComplete="street-address" rows={3} required /></label>
            {guestError && <p className="form-error" role="alert">{guestError}</p>}
            <button className="button button--dark auth-submit" disabled={guestBusy}>{guestBusy ? 'Saving your order…' : `Place order · ${money(cartTotal)}`} <ArrowRight size={17} /></button>
          </form>
          <span className="secure-note"><ShieldCheck size={15} /> Your order will be saved as payment pending</span>
        </section>
      </div>}

      {authOpen && <div className="overlay overlay--center" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthOpen(false) }}>
        <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <button className="icon-button auth-close" onClick={() => setAuthOpen(false)} aria-label="Close sign in"><X size={20} /></button>
          <span className="auth-mark">φ</span>
          <span className="eyebrow">GOOD TO HAVE YOU HERE</span>
          <h2 id="auth-title">{authMode === 'login' ? 'Welcome back.' : 'Make yourself at home.'}</h2>
          <p>{authMode === 'login' ? 'Sign in to finish your order and pick up where you left off.' : 'Create an account to keep your good finds together.'}</p>
          <form onSubmit={submitAuth} className="auth-form">
            {authMode === 'register' && <div className="auth-name-fields"><label>First name<input value={authForm.first_name} onChange={(event) => setAuthForm({ ...authForm, first_name: event.target.value })} autoComplete="given-name" required /></label><label>Last name<input value={authForm.last_name} onChange={(event) => setAuthForm({ ...authForm, last_name: event.target.value })} autoComplete="family-name" required /></label></div>}
            <label>Email address<input type="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} autoComplete="email" required /></label>
            <label>Password<input type="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} minLength={8} required /></label>
            {authError && <p className="form-error" role="alert">{authError}</p>}
            <button className="button button--dark auth-submit" disabled={authBusy}>{authBusy ? 'One moment…' : authMode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{authMode === 'login' ? 'New around here?' : 'Already have an account?'} <button onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError('') }}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
        </section>
      </div>}

      {selectedProduct && <div className="overlay overlay--center" onMouseDown={(event) => { if (event.target === event.currentTarget) closeProduct() }}>
        <section className="product-modal" role="dialog" aria-modal="true" aria-label={selectedProduct.name}>
          <button className="icon-button product-modal__close" onClick={closeProduct} aria-label="Close product details"><X size={20} /></button>
          <div className="product-modal__image"><img src={productImage(selectedProduct, categories)} alt={selectedProduct.name} /></div>
          <div className="product-modal__details"><span className="eyebrow">{categories.find((category) => String(category.id) === String(selectedProduct.category))?.name || 'PHIMART SELECTION'}</span><h2>{selectedProduct.name}</h2><strong className="product-modal__price">{money(selectedProduct.price)}</strong><p>{selectedProduct.description || 'A considered find for a more thoughtful everyday.'}</p><div className="modal-stock"><Check size={15} /> {selectedProduct.stock > 0 ? 'In stock and ready to make itself at home' : 'Currently out of stock'}</div><button className="button button--dark" disabled={selectedProduct.stock < 1} onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); setCartOpen(true) }}>Add to bag <ShoppingBag size={17} /></button></div>
        </section>
      </div>}

      {toast && <div className="toast" role="status"><Check size={17} /><span>{toast}</span><button onClick={() => setToast('')} aria-label="Dismiss message"><X size={15} /></button></div>}
      <button className="mobile-menu" onClick={openBag} aria-label="Open bag"><Menu size={21} /><span>{cartCount}</span></button>
    </div>
  )
}

export default App
