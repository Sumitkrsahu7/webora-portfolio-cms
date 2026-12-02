export type ProjectImage = {
  id: string
  imageUrl: string
  altText?: string | null
  displayOrder: number
}

export type Project = {
  id: string
  title: string
  slug: string
  shortDescription: string
  fullDescription?: string | null
  category?: string | null
  thumbnailUrl?: string | null
  liveUrl?: string | null
  githubUrl?: string | null
  startDate?: string | null
  completionDate?: string | null
  clientName?: string | null
  roleSummary?: string | null
  problemStatement?: string | null
  solutionSummary?: string | null
  outcomeMetrics?: string | null
  featured: boolean
  status: string
  technologies: string[]
  images?: ProjectImage[]
  createdAt?: string | null
  updatedAt?: string | null
  version?: number | null
}
