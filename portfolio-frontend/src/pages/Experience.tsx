import {
  Calendar,
} from 'lucide-react'
import { getPublishedMilestones } from '../content'
import { BRAND } from '../config/brand'
import { Reveal } from '../motion'
import { WhatsAppContactButton, EmailContactButton } from '../components/ContactActions'

export default function ExperiencePage() {
  const experiences = getPublishedMilestones()

  return (
    <section className="page-section experience-page">
      <div className="page-heading">
        <p className="eyebrow">TEAM BACKGROUND</p>
        <h1 className="page-title">
          Engineering <span>background &amp; milestones.</span>
        </h1>
        <p className="page-intro">
          Individual and collaborative engineering milestones behind the {BRAND.name} team.
        </p>

        <div className="experience-heading-actions">
          <WhatsAppContactButton label="Discuss Your Project on WhatsApp" />
          <EmailContactButton label="Email Our Team" />
        </div>
      </div>

      {experiences.length === 0 && (
        <div className="empty-state">
          Company milestones and verified team background entries will be published here as we grow. Reach out directly via WhatsApp or email to discuss how our team can help with your project.
        </div>
      )}

      {experiences.length > 0 && (
        <div className="timeline-container">
          {experiences.map((exp, index) => (
            <div key={exp.id} className="timeline-item">
              <div className="timeline-marker">
                <span className="timeline-dot" />
                {index < experiences.length - 1 && <span className="timeline-line" />}
              </div>

              <Reveal delayMs={index * 60}>
                <article className="timeline-card">
                <div className="timeline-card-header">
                  <div>
                    <h3 className="timeline-role">{exp.title}</h3>
                    <p className="timeline-company">{exp.organization}</p>
                  </div>

                  <div className="timeline-dates">
                    <Calendar size={13} />
                    <span>{exp.period}</span>
                  </div>
                </div>

                <div className="timeline-description">
                  {exp.summary.split('\n').filter(Boolean).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                {exp.technologies.length > 0 && (
                  <div className="timeline-tech-stack">
                    {exp.technologies.map((tech) => (
                      <span key={tech} className="timeline-tech-pill">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </article>
              </Reveal>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
