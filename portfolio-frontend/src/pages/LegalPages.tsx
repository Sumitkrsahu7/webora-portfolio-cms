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
            We respect your privacy and collect only the details needed to respond to your project inquiries, prepare proposals, and deliver requested services.
          </p>
        </Reveal>
      </div>

      <div className="legal-content-stack">
        <article className="legal-card">
          <div className="legal-card-head">
            <ShieldCheck size={18} />
            <h2>1. Information You Share With Us</h2>
          </div>
          <p>
            When you submit our Contact or Request a Quote form, our team collects the details you voluntarily provide—such as your name, email address, phone or WhatsApp number, company name, project requirements, budget range, timeline, and reference URLs.
          </p>
        </article>

        <article className="legal-card">
          <h2>2. How We Use Your Data</h2>
          <p>
            Information submitted through {BRAND.name} is used solely to evaluate your project scope, communicate with you via your preferred contact channel, prepare estimates, and manage active client engagements. We do not sell, rent, or trade your contact details to third parties.
          </p>
        </article>

        <article className="legal-card">
          <h2>3. Storage, Caching &amp; Third-Party Services</h2>
          <p>
            Our website uses browser session storage only to cache public portfolio content for faster page navigation and local storage to remember your Dark/Light theme preference. Submitted inquiries are stored securely in our backend database and may trigger internal team notifications so we can respond promptly.
          </p>
        </article>

        <article className="legal-card">
          <h2>4. Data Retention &amp; Requests</h2>
          <p>
            You may request an update or deletion of your inquiry records at any time by contacting our team through the{' '}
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
          <h2>3. 6-Month Basic Post-Launch Support</h2>
          <p>
            Launched websites and software builds include 6 months of basic support covering functional bug fixes within the originally delivered scope and minor CMS or configuration guidance. New feature modules, major redesigns, or external provider outages are scoped separately.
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
