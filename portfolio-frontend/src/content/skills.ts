import type { CapabilitySkill } from './types'

export const capabilities: CapabilitySkill[] = [
  { id: 'cap-react', name: 'React & TypeScript', category: 'Frontend', displayOrder: 1, published: true },
  { id: 'cap-angular', name: 'Angular', category: 'Frontend', displayOrder: 2, published: true },
  { id: 'cap-html-css', name: 'Responsive HTML5 & CSS3', category: 'Frontend', displayOrder: 3, published: true },
  { id: 'cap-java-spring', name: 'Java 21 & Spring Boot', category: 'Backend & APIs', displayOrder: 4, published: true },
  { id: 'cap-rest-security', name: 'REST APIs & Spring Security', category: 'Backend & APIs', displayOrder: 5, published: true },
  { id: 'cap-sql-server', name: 'Microsoft SQL Server & Flyway', category: 'Data & Storage', displayOrder: 6, published: true },
  { id: 'cap-static-hosting', name: 'Cloudflare Pages & Render Static', category: 'Hosting & Media', displayOrder: 7, published: true },
  { id: 'cap-cloudinary', name: 'Cloudinary Media Optimization', category: 'Hosting & Media', displayOrder: 8, published: true },
]
