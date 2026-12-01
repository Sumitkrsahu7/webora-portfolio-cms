import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { assetUrl, getProfile, prefetchRouteData, subscribeApiCache, type SiteProfile } from '../api'
import { BRAND } from '../config/brand'
import { useRouteSeo } from '../hooks/useRouteSeo'
import { useTheme } from '../hooks/useTheme'
import { ScrollProgress, Magnetic } from '../motion'
import CommandPalette from './CommandPalette'

const navigation = [
  { label: 'Home', path: '/' },
  { label: 'Services', path: '/services' },
  { label: 'Our Work', path: '/our-work' },
  { label: 'About Us', path: '/about' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Contact', path: '/contact' },
]

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  useRouteSeo()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [profile, setProfile] = useState<SiteProfile | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    let active = true
    getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch(() => {})

    const unsub = subscribeApiCache<SiteProfile>('/public/profile', (data) => {
      if (active) setProfile(data)
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    if (menuOpen) {
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  const logoSrc = BRAND.logoUrl || profile?.logoUrl || ''

  return (
    <>
      <ScrollProgress />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)}>
          {logoSrc ? (
            <img
              src={assetUrl(logoSrc, 200)}
              alt={BRAND.name}
              className="brand-logo"
              style={{ height: '26px', width: 'auto', objectFit: 'contain' }}
            />
          ) : (
            <>{BRAND.shortName.toLowerCase()}<span>.</span></>
          )}
        </Link>

        <nav
          id="primary-navigation"
          className={`main-nav ${menuOpen ? 'nav-open' : ''}`}
        >
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMenuOpen(false)}
              onPointerEnter={() => prefetchRouteData(item.path)}
            >
              {item.label}
            </NavLink>
          ))}

          <Link
            className="mobile-contact"
            to="/request-quote"
            onClick={() => setMenuOpen(false)}
          >
            Request a Quote <ArrowUpRight size={15} />
          </Link>
        </nav>

        <div className="header-actions">
          <CommandPalette />
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <Magnetic strength={0.16}>
            <Link
              className="header-cta"
              to="/request-quote"
              onPointerEnter={() => prefetchRouteData('/request-quote')}
            >
              Request a Quote <ArrowUpRight size={15} />
            </Link>
          </Magnetic>
        </div>

        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((previous) => !previous)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <div
        className={`nav-backdrop ${menuOpen ? 'nav-backdrop-visible' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <main id="main-content">{children}</main>

      <footer className="footer">
        <Link className="footer-brand" to="/">
          {BRAND.shortName.toLowerCase()}<span>.</span>
        </Link>

        <span>{profile?.footerTagline || BRAND.tagline}</span>

        <div className="footer-links">
          <Link to="/services" onPointerEnter={() => prefetchRouteData('/services')}>Services</Link>
          <Link to="/our-work" onPointerEnter={() => prefetchRouteData('/our-work')}>Our Work</Link>
          <Link to="/about" onPointerEnter={() => prefetchRouteData('/about')}>About Us</Link>
          <Link to="/pricing" onPointerEnter={() => prefetchRouteData('/pricing')}>Pricing</Link>
          <Link to="/faq" onPointerEnter={() => prefetchRouteData('/faq')}>FAQ</Link>
          <Link to="/request-quote" onPointerEnter={() => prefetchRouteData('/request-quote')}>Request a Quote</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy-policy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>

        <span>© {new Date().getFullYear()} {BRAND.copyrightHolder}</span>
      </footer>
    </>
  )
}
