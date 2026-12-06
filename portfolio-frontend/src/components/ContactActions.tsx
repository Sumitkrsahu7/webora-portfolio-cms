import { Mail, MessageCircle } from 'lucide-react'
import {
  buildEmailUrl,
  buildWhatsAppUrl,
  getProjectEmailBody,
  getProjectEmailSubject,
  getProjectWhatsAppMessage,
  getServiceEmailBody,
  getServiceEmailSubject,
  getServiceWhatsAppMessage,
} from '../utils/contact'

interface ContactButtonProps {
  label?: string
  message?: string
  serviceName?: string
  projectName?: string
  className?: string
}

export function WhatsAppContactButton({
  label = 'Chat on WhatsApp',
  message,
  serviceName,
  projectName,
  className = 'btn btn-primary',
}: ContactButtonProps) {
  const resolvedMessage = serviceName
    ? getServiceWhatsAppMessage(serviceName)
    : projectName
      ? getProjectWhatsAppMessage(projectName)
      : message

  return (
    <a
      href={buildWhatsAppUrl(resolvedMessage)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <MessageCircle size={17} aria-hidden="true" />
      <span>{label}</span>
    </a>
  )
}

interface EmailButtonProps {
  label?: string
  subject?: string
  body?: string
  serviceName?: string
  projectName?: string
  className?: string
}

export function EmailContactButton({
  label = 'Email Our Team',
  subject,
  body,
  serviceName,
  projectName,
  className = 'btn btn-ghost',
}: EmailButtonProps) {
  const resolvedSubject = serviceName
    ? getServiceEmailSubject(serviceName)
    : projectName
      ? getProjectEmailSubject(projectName)
      : subject
  const resolvedBody = serviceName
    ? getServiceEmailBody(serviceName)
    : projectName
      ? getProjectEmailBody(projectName)
      : body

  return (
    <a
      href={buildEmailUrl(resolvedSubject, resolvedBody)}
      className={className}
    >
      <Mail size={17} aria-hidden="true" />
      <span>{label}</span>
    </a>
  )
}
