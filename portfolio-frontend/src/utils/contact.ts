import { SITE_CONFIG } from '../content/site-config.ts'

export function normalizeWhatsAppDigits(raw: string): string {
  return raw.replace(/\D/g, '')
}

export function buildWhatsAppUrl(message?: string): string {
  const digits = normalizeWhatsAppDigits(SITE_CONFIG.whatsappNumber)
  const text = (message || SITE_CONFIG.defaultWhatsAppMessage).trim()
  if (!digits) return '#'
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function buildEmailUrl(subject?: string, body?: string): string {
  const email = SITE_CONFIG.contactEmail.trim()
  if (!email) return '#'
  const resolvedSubject = (subject || SITE_CONFIG.defaultEmailSubject).trim()
  const resolvedBody = (body || SITE_CONFIG.defaultEmailBody).trim()
  return `mailto:${email}?subject=${encodeURIComponent(resolvedSubject)}&body=${encodeURIComponent(resolvedBody)}`
}

export function getServiceWhatsAppMessage(serviceName: string): string {
  return `Hi Velanture, I am interested in your ${serviceName} service. I would like to discuss my requirements.`
}

export function getProjectWhatsAppMessage(projectName: string): string {
  return `Hi Velanture, I saw your ${projectName} project and would like to discuss a similar solution.`
}

export function getWebsiteDevelopmentWhatsAppMessage(): string {
  return 'Hi Velanture, I am interested in developing a website for my business. I would like to discuss the requirements.'
}

export function getAppDevelopmentWhatsAppMessage(): string {
  return 'Hi Velanture, I would like to discuss an application development project.'
}

export function getProjectDiscussionWhatsAppMessage(): string {
  return 'Hi Velanture, I would like to discuss a project with your team. Could we connect?'
}

export function getServiceEmailSubject(serviceName: string): string {
  return `Service Enquiry: ${serviceName} — Velanture`
}

export function getProjectEmailSubject(projectName: string): string {
  return `Project Enquiry (Similar to ${projectName}) — Velanture`
}

export function getServiceEmailBody(serviceName: string): string {
  return [
    'Hi Velanture Team,',
    '',
    `I am interested in your ${serviceName} service and would like to discuss my requirements.`,
    '',
    'Please let me know how we can connect.',
    '',
    'Regards,',
  ].join('\n')
}

export function getProjectEmailBody(projectName: string): string {
  return [
    'Hi Velanture Team,',
    '',
    `I saw your ${projectName} project and would like to discuss a similar solution.`,
    '',
    'Please let me know how we can connect.',
    '',
    'Regards,',
  ].join('\n')
}
