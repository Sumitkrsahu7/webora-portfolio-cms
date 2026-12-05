import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { assetUrl, getProfile, prefetchRouteData, subscribeApiCache, type SiteProfile } from '../api'
import { BRAND } from '../config/brand'
import { useRouteSeo } from '../hooks/useRouteSeo'
import { useTheme } from '../hooks/useTheme'
import { useViewportOrientation } from '../hooks/useViewportOrientation'
import { useGlobalScrollReveal } from '../hooks/useGlobalScrollReveal'
import { ScrollProgress, Magnetic } from '../motion'
import { isSafeExternalUrl } from '../utils'
import CommandPalette from './CommandPalette'
import AnimeAssistant from './AnimeAssistant'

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
  useViewportOrientation()
  useGlobalScrollReveal()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [profile, setProfile] = useState<SiteProfile | null>(null)
  const navRef = useRef<HTMLElement | null>(null)
  const menuToggleRef = useRef<HTMLButtonElement | null>(null)
  const wasMenuOpenRef = useRef(false)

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
      .catch(() => { })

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
      if (!menuOpen) return
      if (event.key === 'Escape') {
        setMenuOpen(false)
        return
      }
      if (event.key === 'Tab' && navRef.current) {
        const focusables = Array.from(
          navRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  useEffect(() => {
    if (menuOpen) {
      wasMenuOpenRef.current = true
      const firstLink = navRef.current?.querySelector<HTMLElement>('a[href]')
      window.requestAnimationFrame(() => firstLink?.focus())
    } else if (wasMenuOpenRef.current) {
      wasMenuOpenRef.current = false
      menuToggleRef.current?.focus()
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
            <>{BRAND.shortName.toLowerCase()}</>
          )}
        </Link>

        <nav
          ref={navRef}
          id="primary-navigation"
          aria-label="Primary navigation"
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
          ref={menuToggleRef}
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

      <footer className="agency-footer">
        <div className="agency-footer-shell">
          <div className="agency-footer-top">
            <div className="footer-brand-panel">
              <div className="footer-brand-head">
                <Link className="footer-brand" to="/">
                  {BRAND.shortName.toLowerCase()}
                </Link>
                <span className="footer-status-pill">
                  <span className="status-dot" aria-hidden="true" />
                  Available for projects
                </span>
              </div>

              <p className="footer-brand-tagline">
                {profile?.footerTagline ||
                  'Digital experiences, thoughtfully built. A collaborative digital solutions studio helping businesses build trust online.'}
              </p>

              <div className="footer-connect-bar">
                {(() => {
                  const rawEmail = profile?.email?.trim() || ''
                  const displayEmail =
                    rawEmail && !rawEmail.toLowerCase().includes('itzurwebora')
                      ? rawEmail
                      : BRAND.email
                  return displayEmail ? (
                    <a className="footer-email-chip" href={`mailto:${displayEmail}`}>
                      {displayEmail}
                    </a>
                  ) : null
                })()}

                <Link className="footer-inquiry-btn" to="/contact">
                  <span>Inquiry Form</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>

                {isSafeExternalUrl(profile?.linkedinUrl) && (
                  <a
                    className="footer-social-chip"
                    href={profile!.linkedinUrl!.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}

                {isSafeExternalUrl(profile?.githubUrl) && (
                  <a
                    className="footer-social-chip"
                    href={profile!.githubUrl!.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div className="footer-nav-grid">
              <div className="agency-footer-col">
                <h3>Explore</h3>
                <ul>
                  <li><Link to="/services" onPointerEnter={() => prefetchRouteData('/services')}>Services</Link></li>
                  <li><Link to="/our-work" onPointerEnter={() => prefetchRouteData('/our-work')}>Our Work</Link></li>
                  <li><Link to="/pricing" onPointerEnter={() => prefetchRouteData('/pricing')}>Pricing</Link></li>
                  <li><Link to="/about" onPointerEnter={() => prefetchRouteData('/about')}>About Us</Link></li>
                  <li><Link to="/reviews" onPointerEnter={() => prefetchRouteData('/reviews')}>Client Reviews</Link></li>
                  <li><Link to="/faq" onPointerEnter={() => prefetchRouteData('/faq')}>FAQ</Link></li>
                </ul>
              </div>

              <div className="agency-footer-col">
                <h3>Start a Project</h3>
                <ul>
                  <li><Link to="/request-quote" onPointerEnter={() => prefetchRouteData('/request-quote')}>Request a Quote</Link></li>
                  <li><Link to="/contact">Contact Our Team</Link></li>
                  <li><Link to="/experience">Team Background</Link></li>
                  <li><Link to="/skills">Tools &amp; Stack</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="agency-footer-bottom">
            <span>© {new Date().getFullYear()} {BRAND.copyrightHolder}. All rights reserved.</span>
            <div className="agency-footer-legal">
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/terms">Terms &amp; Guidelines</Link>
            </div>
          </div>
        </div>
      </footer>

      <AnimeAssistant />
    </>
  )
}
