import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Info, ShieldCheck, AlertCircle } from 'lucide-react'
import { getPublishedPricingPackages, getPublishedServicePolicies } from '../content'
import type { ServicePolicy } from '../content/types'
import FaqSection from '../components/FaqSection'
import { Reveal, SpotlightCard, TextReveal } from '../motion'

function policyIcon(type: ServicePolicy['policyType']) {
  switch (type) {
    case 'SUPPORT_INCLUDED':
      return ShieldCheck
    case 'SUPPORT_EXCLUDED':
      return AlertCircle
    default:
      return Info
  }
}

export default function Pricing() {
  const activePackages = getPublishedPricingPackages()
  const activePolicies = getPublishedServicePolicies()

  return (
    <section className="page-section pricing-page">
      <div className="page-heading">
        <p className="eyebrow">TRANSPARENT INR PRICING</p>
        <TextReveal
          text="Clear investment tiers, zero hidden retainers."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={3}
        />
        <Reveal delayMs={150} immediate>
          <p className="page-intro">
            Start with a right-sized static, business, or advanced package—with 45 days of post-deploy support included and domain/hosting costs kept transparently in your name.
          </p>
        </Reveal>
        <div className="pricing-compare-note">
          Every tier is built mobile-first with clean design and clear communication. Choose the Starter Static plan if you need a fast online presence today, or scale up to CMS and custom workflows when your business requires them.
        </div>
      </div>

      <div className="pricing-grid">
          {activePackages.map((pkg, idx) => {
            const features = pkg.features
            return (
              <Reveal key={pkg.slug + pkg.name} delayMs={idx * 65}>
                <SpotlightCard
                  className={`pricing-card ${pkg.highlighted ? 'pricing-card-featured' : ''}`}
                >
                <div className="pricing-card-head">
                  {pkg.categoryLabel && (
                    <span className="pricing-badge">{pkg.categoryLabel}</span>
                  )}
                  <h2>{pkg.name}</h2>
                  <div className="pricing-amount">{pkg.priceLabel}</div>
                  {pkg.billingNote && (
                    <p className="pricing-billing-note">{pkg.billingNote}</p>
                  )}
                </div>

                {pkg.idealFor && <p className="pricing-ideal">{pkg.idealFor}</p>}

                {pkg.supportPeriodLabel && (
                  <div className="pricing-support-pill">
                    <ShieldCheck size={14} />
                    <span>{pkg.supportPeriodLabel}</span>
                  </div>
                )}

                {features.length > 0 && (
                  <ul className="pricing-features">
                    {features.map((feat) => (
                      <li key={feat}>
                        <CheckCircle2 size={15} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {pkg.exclusions && (
                  <p className="pricing-exclusion">{pkg.exclusions}</p>
                )}

                <Link
                  className={`button ${pkg.highlighted ? 'primary' : 'secondary'} full-btn`}
                  to={`/request-quote?package=${encodeURIComponent(pkg.name)}`}
                >
                  {pkg.ctaLabel || 'Request a Quote'} <ArrowUpRight size={16} />
                </Link>
              </SpotlightCard>
            </Reveal>
            )
          })}
        </div>

      <div className="policies-section">
        <div className="section-subhead">
          <p className="eyebrow">SEPARATE COSTS &amp; SUPPORT TERMS</p>
          <h2>
            What is separate &amp; how <span>45-day support works.</span>
          </h2>
        </div>

        <div className="policy-grid">
          {activePolicies.map((pol) => {
            const Icon = policyIcon(pol.policyType)
            const bullets = pol.bulletPoints
            return (
              <article className={`policy-card policy-${pol.policyType.toLowerCase()}`} key={pol.title}>
                <div className="policy-icon-row">
                  <Icon size={20} />
                  <span>{pol.policyType.replace('_', ' ')}</span>
                </div>
                <h3>{pol.title}</h3>
                <p className="policy-summary">{pol.summary}</p>
                {bullets.length > 0 && (
                  <ul className="policy-bullets">
                    {bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      </div>

      <FaqSection
        limit={4}
        showAllLink
        eyebrow="PRICING & SUPPORT FAQ"
        titlePrefix="Questions on billing & "
        titleAccent="45-day support."
      />
    </section>
  )
}
