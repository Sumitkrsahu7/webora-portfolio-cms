import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Github, Linkedin, ShieldCheck, Layers3, Clock, Compass, Users, Workflow, MapPin } from 'lucide-react'
import {
  assetUrl,
  getProfile,
  getTeamMembers,
  subscribeApiCache,
  type SiteProfile,
  type TeamMember,
} from '../api'
import { BRAND } from '../config/brand'
import { Magnetic, Reveal, TextReveal } from '../motion'
import { isSafeExternalUrl } from '../utils'

interface DifferentiatorPillar {
  code: string
  title: string
  description: string
}

const DEFAULT_PILLARS: DifferentiatorPillar[] = [
  {
    code: '01',
    title: 'Collaborative Team Delivery',
    description:
      'Planning, UI/UX, full-stack engineering, and QA are handled together as a cohesive team rather than disconnected handoffs.',
  },
  {
    code: '02',
    title: 'Transparent INR Scoping & Pricing',
    description:
      'Structured package tiers, clear separation between build cost and external domain/hosting bills, and milestone visibility from day one.',
  },
  {
    code: '03',
    title: 'Production Security & Speed',
    description:
      'Clean full-stack architecture, validated APIs, role-based CMS administration, and optimized asset delivery across mobile and desktop.',
  },
  {
    code: '04',
    title: '45-Day Post-Deploy Support',
    description:
      'Ongoing post-launch basic support covers bug fixes and minor operational adjustments cleanly without locking clients out of their platform.',
  },
]

function parsePillars(rawJson?: string | null): DifferentiatorPillar[] {
  if (!rawJson) return DEFAULT_PILLARS
  try {
    const parsed = JSON.parse(rawJson)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((item) => item && typeof item.title === 'string' && typeof item.description === 'string')
        .slice(0, 4)
        .map((item, idx) => ({
          code: typeof item.code === 'string' ? item.code : String(idx + 1).padStart(2, '0'),
          title: item.title,
          description: item.description,
        }))
    }
  } catch {
    // Fall back to default pillars when JSON is absent or malformed
  }
  return DEFAULT_PILLARS
}

const PILLAR_ICONS = [Compass, Layers3, ShieldCheck, Clock]

export default function About() {
  const [profile, setProfile] = useState<SiteProfile | null>(null)
  const [team, setTeam] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.allSettled([getProfile(), getTeamMembers()])
      .then(([profileRes, teamRes]) => {
        if (!active) return
        if (profileRes.status === 'fulfilled') setProfile(profileRes.value)
        if (teamRes.status === 'fulfilled') {
          setTeam(teamRes.value.filter((m) => m.published))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const unsubProfile = subscribeApiCache<SiteProfile>('/public/profile', (data) => {
      if (active) setProfile(data)
    })
    const unsubTeam = subscribeApiCache<TeamMember[]>('/public/team', (data) => {
      if (active) setTeam(data.filter((m) => m.published))
    })

    return () => {
      active = false
      unsubProfile()
      unsubTeam()
    }
  }, [])

  const pillars = parsePillars(profile?.differentiatorsJson)
  const rawStory =
    profile?.companyStory ||
    profile?.bio ||
    `${BRAND.name} partners with startups, growing service businesses, and organizations to plan, design, build, and maintain websites, e-commerce storefronts, and custom web applications.`
  const storyText = rawStory.replace(/\bwebora\b/gi, BRAND.name)
  const introText = (
    profile?.companyTagline ||
    profile?.headline ||
    `${BRAND.name} is a collaborative digital solutions team focused on practical software architecture, clear delivery, and dependable long-term support.`
  ).replace(/\bwebora\b/gi, BRAND.name)

  return (
    <div className="page-section about-page">
      <section className="about-overview-block">
        <div className="about-hero-banner">
          <div className="about-hero-copy">
            <p className="eyebrow">ABOUT {BRAND.shortName.toUpperCase()}</p>
            <TextReveal
              text="A collaborative team building reliable digital solutions."
              as="h1"
              className="about-hero-title"
              immediate
              accentLastWords={3}
            />
            <Reveal delayMs={150} immediate>
              <p className="page-intro">{introText}</p>
            </Reveal>

            <div className="agency-hero-actions" style={{ marginTop: '22px' }}>
              <Magnetic strength={0.14}>
                <Link className="button primary" to="/request-quote">
                  Start a Project <ArrowUpRight size={16} />
                </Link>
              </Magnetic>
              <Link className="button secondary" to="/our-work">
                Explore Our Work
              </Link>
            </div>
          </div>

          <aside className="about-studio-card" aria-label={`${BRAND.name} studio snapshot`}>
            <div className="about-studio-head">
              <span className="eyebrow" style={{ marginBottom: 2 }}>STUDIO SNAPSHOT</span>
              <strong>{BRAND.name}</strong>
            </div>

            <div className="about-studio-stats">
              <div className="about-studio-stat">
                <span>LOCATION</span>
                <strong>
                  <MapPin size={13} aria-hidden="true" /> {profile?.location || BRAND.location}
                </strong>
              </div>
              <div className="about-studio-stat">
                <span>MODEL</span>
                <strong>Unified Product Team</strong>
              </div>
              <div className="about-studio-stat">
                <span>SUPPORT</span>
                <strong>45-Day Post-Launch</strong>
              </div>
              <div className="about-studio-stat">
                <span>FOCUS</span>
                <strong>Web, Stores &amp; Apps</strong>
              </div>
            </div>
          </aside>
        </div>

        <div className="about-story-grid">
          <article className="about-story-card">
            <div className="about-story-head">
              <span className="about-story-icon" aria-hidden="true">
                <Users size={18} />
              </span>
              <h2>Who we are</h2>
            </div>
            <p>{storyText}</p>
          </article>

          <article className="about-story-card">
            <div className="about-story-head">
              <span className="about-story-icon" aria-hidden="true">
                <Workflow size={18} />
              </span>
              <h2>How our team works with clients</h2>
            </div>
            <p>
              We start by understanding your business operations, target customers, and budget before selecting technology. Every build prioritizes maintainability, fast loading speeds, and straightforward content control.
            </p>
            <div className="about-meta-pills">
              {(profile?.location || BRAND.location) && <span>{profile?.location || BRAND.location}</span>}
              {profile?.businessHours && <span>{profile.businessHours}</span>}
              {profile?.responseSla && <span>Response SLA: {profile.responseSla}</span>}
            </div>
          </article>
        </div>
      </section>

      <section className="about-pillars-section">
        <div className="section-subhead">
          <p className="eyebrow">OUR APPROACH</p>
          <h2>
            What makes our team <span>different.</span>
          </h2>
        </div>

        <div className="pillars-grid">
          {pillars.map((pillar, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length]
            return (
              <article className="pillar-card" key={pillar.code + pillar.title}>
                <div className="pillar-top">
                  <span className="pillar-index">{pillar.code}</span>
                  <Icon size={20} />
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section className="about-team-section">
        <div className="section-subhead">
          <p className="eyebrow">MEET OUR TEAM</p>
          <h2>
            The people behind <span>{BRAND.name}.</span>
          </h2>
        </div>

        {loading && (
          <div className="team-grid" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div className="team-card skeleton-shimmer" style={{ minHeight: '220px' }} key={i} />
            ))}
          </div>
        )}

        {!loading && team.length === 0 && (
          <div className="empty-state">
            Individual team member profiles are currently being updated. Reach out to connect directly with our engineering and design team.
          </div>
        )}

        {!loading && team.length > 0 && (
          <div className="team-grid">
            {team.map((member) => (
              <article className="team-card" key={member.id}>
                <div className="team-card-header">
                  {member.avatarUrl ? (
                    <img
                      className="team-avatar"
                      src={assetUrl(member.avatarUrl, 320)}
                      alt={member.name}
                      loading="lazy"
                      decoding="async"
                      width={64}
                      height={64}
                    />
                  ) : (
                    <div className="team-avatar-fallback" aria-hidden="true">
                      {member.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3>{member.name}</h3>
                    <p className="team-role">{member.roleTitle}</p>
                    {member.specialty && <span className="team-specialty">{member.specialty}</span>}
                  </div>
                </div>

                {member.bio && <p className="team-bio">{member.bio}</p>}

                {(isSafeExternalUrl(member.linkedinUrl) || isSafeExternalUrl(member.githubUrl)) && (
                  <div className="team-links">
                    {isSafeExternalUrl(member.linkedinUrl) && (
                      <a
                        href={member.linkedinUrl!}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} LinkedIn`}
                      >
                        <Linkedin size={15} /> LinkedIn
                      </a>
                    )}
                    {isSafeExternalUrl(member.githubUrl) && (
                      <a
                        href={member.githubUrl!}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} GitHub`}
                      >
                        <Github size={15} /> GitHub
                      </a>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="about-cta-row">
        <Link className="button primary" to="/request-quote">
          Request a Quote <ArrowUpRight size={16} />
        </Link>
        <Link className="button secondary" to="/services">
          Explore Our Services
        </Link>
        <Link className="button secondary" to="/skills">
          Technical Capabilities
        </Link>
      </div>
    </div>
  )
}
