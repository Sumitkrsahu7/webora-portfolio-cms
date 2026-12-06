import { Link } from 'react-router-dom'
import { ArrowUpRight, ShieldCheck, FileText } from 'lucide-react'
import { BRAND } from '../config/brand'
import { Reveal, TextReveal } from '../motion'

export function PrivacyPolicy() {
  return (
    <section className="page-section legal-page">
      <div className="page-heading">
        <p className="eyebrow">PRIVACY POLICY</p>
        <TextReveal
          text={`How ${BRAND.name} handles your information.`}
          as="h1"
          className="page-title"
          immediate
          accentLastWords={2}
        />
        <Reveal delayMs={140} immediate>
          <p className="page-intro">
            {BRAND.name} operates as a completely static website with zero backend enquiry storage or tracking databases.
          </p>
        </Reveal>
      </div>

      <div className="legal-content-stack">
        <article className="legal-card">
          <div className="legal-card-head">
            <ShieldCheck size={18} />
            <h2>1. No Website Form Collection or Server Storage</h2>
          </div>
          <p>
            This website does not contain enquiry submission forms, user accounts, or backend databases. When you choose to contact {BRAND.name} via WhatsApp or email, your message is sent directly through your own WhatsApp or email application.
          </p>
        </article>

        <article className="legal-card">
          <h2>2. How We Use Direct Conversations</h2>
          <p>
            Details you voluntarily share in a direct WhatsApp chat or email with {BRAND.name} are used solely to understand your project scope, prepare estimates, and communicate about your engagement. We do not sell, rent, or trade your contact details to third parties.
          </p>
        </article>

        <article className="legal-card">
          <h2>3. Browser Storage &amp; Third-Party Links</h2>
          <p>
            Our website uses browser local storage only to remember your Dark/Light theme preference. No enquiry records, authentication tokens, or personal profiles are stored by this website. External links to WhatsApp or email apps are governed by your chosen communication provider&apos;s privacy policy.
          </p>
        </article>

        <article className="legal-card">
          <h2>4. Questions &amp; Contact</h2>
          <p>
            If you have any questions about privacy or prior project correspondence, please reach out directly via our{' '}
            <Link className="inline-legal-link" to="/contact">Contact page</Link>.
          </p>
        </article>
      </div>
    </section>
  )
}

export function Terms() {
  return (
    <section className="page-section legal-page">
      <div className="page-heading">
        <p className="eyebrow">TERMS &amp; ENGAGEMENT GUIDELINES</p>
        <TextReveal
          text="Clear expectations for every engagement."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={2}
        />
        <Reveal delayMs={140} immediate>
          <p className="page-intro">
            These general terms outline how {BRAND.name} scopes, delivers, and supports digital projects. Specific project timelines and deliverables are always confirmed in writing before work begins.
          </p>
        </Reveal>
      </div>

      <div className="legal-content-stack">
        <article className="legal-card">
          <div className="legal-card-head">
            <FileText size={18} />
            <h2>1. Estimates, Scope &amp; Milestones</h2>
          </div>
          <p>
            Package prices listed on our <Link className="inline-legal-link" to="/pricing">Pricing page</Link> serve as transparent starting guides. Every project begins with a mutually agreed written scope, milestone schedule, and confirmed quote before development starts.
          </p>
        </article>

        <article className="legal-card">
          <h2>2. Domain, Hosting &amp; Third-Party Costs</h2>
          <p>
            Unless explicitly agreed otherwise, domain registrations, cloud hosting plans, SSL/CDN upgrades beyond free tiers, and paid third-party APIs or payment gateway fees are billed directly to the client so ownership remains 100% in your name.
          </p>
        </article>

        <article className="legal-card">
          <h2>3. 45-Day Post-Deploy Support</h2>
          <p>
            Launched websites and software builds include 45 days of post-deploy support covering functional bug fixes within the originally delivered scope and minor CMS or configuration guidance. New feature modules, major redesigns, or external provider outages are scoped separately.
          </p>
        </article>

        <article className="legal-card">
          <h2>4. Intellectual Property &amp; Handover</h2>
          <p>
            Upon full project completion and agreed milestone settlement, clients receive ownership and administrative access to their agreed project deliverables and CMS content.
          </p>
        </article>
      </div>

      <div className="about-cta-row" style={{ marginTop: '36px' }}>
        <Link className="button primary" to="/request-quote">
          Request a Quote <ArrowUpRight size={16} />
        </Link>
        <Link className="button secondary" to="/contact">
          Contact Our Team
        </Link>
      </div>
    </section>
  )
}
