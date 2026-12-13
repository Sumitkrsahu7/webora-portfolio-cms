import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Sparkles, X } from 'lucide-react'
import { useReducedMotion } from '../motion'

interface GuideRoute {
  label: string
  hint: string
  path: string
}

const GUIDE_ROUTES: GuideRoute[] = [
  { label: 'Services', hint: 'See what we build', path: '/services' },
  { label: 'Our Work', hint: 'Browse case studies', path: '/our-work' },
  { label: 'Pricing', hint: 'Plans from ₹4,000', path: '/pricing' },
  { label: 'Request Quote', hint: 'Start your project', path: '/request-quote' },
  { label: 'Contact', hint: 'Talk to our team', path: '/contact' },
]

/**
 * Non-intrusive 3D-shaded anime guide docked at the bottom-right corner.
 * Greets vis  itors, cycles quick section shortcuts, and navigates on tap.
 */
export default function AnimeAssistant() {
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useReducedMotion()

  const [minimized, setMinimized] = useState(false)
  const [routeIdx, setRouteIdx] = useState(0)

  useEffect(() => {
    if (reduced || minimized) return
    const id = window.setInterval(() => {
      setRouteIdx((prev) => (prev + 1) % GUIDE_ROUTES.length)
    }, 3600)
    return () => window.clearInterval(id)
  }, [reduced, minimized])

  const currentGuide = GUIDE_ROUTES[routeIdx]
  const isCurrentPage = location.pathname === currentGuide.path
  const displayGuide = isCurrentPage
    ? GUIDE_ROUTES[(routeIdx + 1) % GUIDE_ROUTES.length]
    : currentGuide

  if (minimized) {
    return (
      <button
        type="button"
        className="anime-mini-pill"
        onClick={() => setMinimized(false)}
        aria-label="Open assistant guide"
      >
        <Sparkles size={14} aria-hidden="true" />
        <span>Guide</span>
      </button>
    )
  }

  return (
    <aside className="anime-assistant-dock" aria-label="Interactive site guide">
      <div className="anime-speech-bubble">
        <button
          type="button"
          className="anime-dismiss-btn"
          aria-label="Minimize guide"
          onClick={() => setMinimized(true)}
        >
          <X size={12} />
        </button>

        <p className="anime-greeting">Hi! We are here for you ✨</p>

        <button
          type="button"
          className="anime-route-chip"
          onClick={() => navigate(displayGuide.path)}
        >
          <span className="anime-route-text">
            <strong>{displayGuide.label}</strong>
            <small>{displayGuide.hint}</small>
          </span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="anime-avatar-stack">
        <button
          type="button"
          className="anime-mobile-dest"
          onClick={() => navigate(displayGuide.path)}
          aria-label={`Go to ${displayGuide.label}`}
        >
          <span>{displayGuide.label}</span>
          <ArrowUpRight size={11} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="anime-avatar-btn"
          aria-label={`Go to ${displayGuide.label}`}
          onClick={() => navigate(displayGuide.path)}
        >
          <svg viewBox="0 0 110 120" className="anime-girl-svg" aria-hidden="true">
            <defs>
              <radialGradient id="animeSkin" cx="45%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffe7d6" />
                <stop offset="70%" stopColor="#f7cbb2" />
                <stop offset="100%" stopColor="#e6ac8e" />
              </radialGradient>
              <linearGradient id="animeHair" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="50%" stopColor="#312e81" />
                <stop offset="100%" stopColor="#1e1b4b" />
              </linearGradient>
              <linearGradient id="animeHairSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0" />
                <stop offset="50%" stopColor="#e0e7ff" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#a5b4fc" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="animeJacket" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="60%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#3730a3" />
              </linearGradient>
              <linearGradient id="animeEye" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#312e81" />
                <stop offset="55%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>

            {/* Soft 3D drop shadow */}
            <ellipse cx="55" cy="113" rx="28" ry="5" fill="#000000" opacity="0.28" />

            <g className="anime-float-group">
              {/* Back hair volume */}
              <path
                d="M24 44 Q18 76 28 96 Q42 86 55 88 Q68 86 82 96 Q92 76 86 44 Q82 14 55 14 Q28 14 24 44 Z"
                fill="url(#animeHair)"
              />

              {/* 3D Shaded Outfit / Jacket */}
              <path
                d="M34 80 Q55 74 76 80 L83 108 Q55 114 27 108 Z"
                fill="url(#animeJacket)"
              />
              <path d="M46 80 L55 94 L64 80 Z" fill="#f8fafc" opacity="0.92" />
              <circle cx="55" cy="96" r="3" fill="#2dd4bf" />

              {/* Waving right hand */}
              <g className="anime-wave-arm">
                <path d="M75 84 Q92 72 90 58" stroke="url(#animeJacket)" strokeWidth="9" strokeLinecap="round" fill="none" />
                <circle cx="90" cy="56" r="5.5" fill="url(#animeSkin)" />
              </g>

              {/* Neck */}
              <rect x="49" y="68" width="12" height="14" rx="5" fill="#eab396" />

              {/* 3D Shaded Face */}
              <path
                d="M33 44 Q33 74 55 76 Q77 74 77 44 Q77 24 55 24 Q33 24 33 44 Z"
                fill="url(#animeSkin)"
              />

              {/* Soft blush */}
              <ellipse cx="40" cy="56" rx="4.5" ry="2.2" fill="#fb7185" opacity="0.35" />
              <ellipse cx="70" cy="56" rx="4.5" ry="2.2" fill="#fb7185" opacity="0.35" />

              {/* Anime Eyes with specular highlights */}
              <g className="anime-eyes">
                {/* Left eye */}
                <ellipse cx="44" cy="49" rx="5.2" ry="6.2" fill="#ffffff" />
                <ellipse cx="44.5" cy="49.5" rx="3.8" ry="5" fill="url(#animeEye)" />
                <circle cx="43" cy="47" r="1.6" fill="#ffffff" />
                <circle cx="46" cy="52" r="0.8" fill="#ffffff" />
                <path d="M38 44 Q44 40 50 44" stroke="#1e1b4b" strokeWidth="2.2" strokeLinecap="round" fill="none" />

                {/* Right eye */}
                <ellipse cx="66" cy="49" rx="5.2" ry="6.2" fill="#ffffff" />
                <ellipse cx="65.5" cy="49.5" rx="3.8" ry="5" fill="url(#animeEye)" />
                <circle cx="64" cy="47" r="1.6" fill="#ffffff" />
                <circle cx="67" cy="52" r="0.8" fill="#ffffff" />
                <path d="M60 44 Q66 40 72 44" stroke="#1e1b4b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>

              {/* Cute smile */}
              <path d="M51 62 Q55 66 59 62" stroke="#be185d" strokeWidth="1.8" strokeLinecap="round" fill="none" />

              {/* Front Hair Bangs + 3D Highlight */}
              <path
                d="M30 44 Q33 18 55 16 Q77 18 80 44 Q72 28 63 38 Q56 26 48 39 Q39 28 30 44 Z"
                fill="url(#animeHair)"
              />
              <path
                d="M38 28 Q55 22 72 28"
                stroke="url(#animeHairSheen)"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />

              {/* Floating glowing hair clip */}
              <circle cx="72" cy="30" r="3" fill="#2dd4bf" />
            </g>
          </svg>
        </button>
      </div>
    </aside>
  )
}
