import { environment } from '../environments/environment';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { ADMIN_BRAND } from './brand.config';
import { ADMIN_TOKEN_KEY, AdminSessionService } from './admin-session.service';
import {
  DifferentiatorPillarItem,
  isSafeAdminUrl,
  normalizeProjectGallery,
  parseDifferentiatorsJson,
  resolveAdminAssetUrl,
  serializeDifferentiatorsJson,
  utf8ByteLength
} from './contract-utils';
import { ExperiencesPanelComponent } from './components/experiences-panel.component';
import { TeamMembersPanelComponent } from './components/team-members-panel.component';
import { ProcessStepsPanelComponent } from './components/process-steps-panel.component';
import { PricingPoliciesPanelComponent } from './components/pricing-policies-panel.component';
import { FaqsPanelComponent } from './components/faqs-panel.component';

const API_URL = environment.apiUrl;
const API_ORIGIN = new URL(API_URL).origin;

type ProjectStatus = 'DRAFT' | 'PUBLISHED';

interface Project {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription?: string;
  category?: string;
  thumbnailUrl?: string;
  liveUrl?: string;
  githubUrl?: string;
  startDate?: string;
  completionDate?: string;
  clientName?: string | null;
  roleSummary?: string | null;
  problemStatement?: string | null;
  solutionSummary?: string | null;
  outcomeMetrics?: string | null;
  featured: boolean;
  status: ProjectStatus;
  technologies: string[];
  images?: ProjectImage[];
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

interface ProjectImage {
  id?: string;
  imageUrl: string;
  altText?: string | null;
  displayOrder?: number;
}

interface ProjectPage {
  content: Project[];
  totalElements: number;
  totalPages: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
}

interface Skill {
  id: string;
  name: string;
  category: string | null;
  proficiency: number | null;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

interface ServiceItem {
  id: string;
  title: string;
  slug?: string;
  shortDescription?: string;
  description: string;
  targetAudience?: string;
  keyFeaturesJson?: string;
  deliverablesJson?: string;
  startingPriceLabel?: string;
  deliveryTimeline?: string;
  ctaLabel?: string;
  overviewDetails?: string;
  icon: string | null;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

interface SiteProfile {
  id?: string;
  name: string;
  headline: string;
  bio: string;
  email: string;
  phone: string;
  location: string;
  avatarUrl: string;
  resumeUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  companyTagline?: string;
  companyStory?: string;
  differentiatorsJson?: string;
  whatsappNumber?: string;
  supportEmail?: string;
  businessHours?: string;
  responseSla?: string;
  footerTagline?: string;
  logoUrl?: string;
  updatedAt?: string;
  version?: number;
}

interface Testimonial {
  id?: string;
  name: string;
  role: string;
  company: string;
  content: string;
  avatarUrl: string;
  mediaType?: 'WRITTEN' | 'VIDEO';
  videoUrl?: string;
  thumbnailUrl?: string;
  projectTitle?: string;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

interface Inquiry {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  inquiryType?: 'GENERAL' | 'QUOTE' | string;
  phone?: string | null;
  companyName?: string | null;
  projectCategory?: string | null;
  selectedPackage?: string | null;
  budgetRange?: string | null;
  targetTimeline?: string | null;
  projectRequirements?: string | null;
  websiteOrReferenceUrl?: string | null;
  preferredContactMethod?: string | null;
  internalNotes?: string | null;
  status: 'NEW' | 'READ' | 'REPLIED';
  createdAt: string;
  updatedAt: string;
  version?: number;
}

interface InquiryPage {
  content: Inquiry[];
  totalElements: number;
  totalPages: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
}

interface InquirySummary {
  total: number;
  quotes: number;
  newCount: number;
  readCount: number;
  repliedCount: number;
}

interface AdminProfile {
  email: string;
  role: string;
}

interface Administrator {
  id: string;
  email: string;
  role: string;
  enabled: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ExperiencesPanelComponent,
    TeamMembersPanelComponent,
    ProcessStepsPanelComponent,
    PricingPoliciesPanelComponent,
    FaqsPanelComponent
  ],
  template: `
    @if (!token) {
      <div class="login-page">
        <form class="login-card" (ngSubmit)="login()">
          <div class="brand">{{ brand.name }}<span>.</span></div>
          <p class="eyebrow">CONTENT MANAGEMENT SYSTEM</p>
          <h1>Welcome back.</h1>
          <p class="muted">Sign in to manage your website.</p>

          <label>Email address</label>
          <input
            type="email"
            name="email"
            [(ngModel)]="email"
            placeholder="admin@example.com"
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            [(ngModel)]="password"
            placeholder="Enter your password"
            required
          />

          @if (error) {
            <div class="alert error" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <span>{{ error }}</span>
              @if (conflictReloadPending) {
                <button
                  type="button"
                  class="secondary"
                  (click)="reloadConflictedView()"
                >
                  Reload latest version
                </button>
              }
            </div>
          }

          <button class="primary full" type="submit" [disabled]="busy">
            {{ busy ? 'Signing in...' : 'Sign in to dashboard' }}
          </button>

          <p class="login-foot">{{ brand.name }} · Private administration</p>
        </form>
      </div>
    } @else {
      <div class="app-shell">
        <div
          class="sidebar-backdrop"
          [class.active]="mobileMenu"
          (click)="mobileMenu = false"
          aria-hidden="true"
        ></div>
        <aside
          id="admin-sidebar"
          class="sidebar"
          [class.mobile-open]="mobileMenu"
        >
          <div class="sidebar-header">
            <a
              class="brand"
              href="#"
              (click)="navigate('overview'); $event.preventDefault()"
            >
              {{ brand.name }}<span>.</span>
              <small>ADMIN WORKSPACE</small>
            </a>
            <button
              type="button"
              class="sidebar-close"
              aria-label="Close navigation sidebar"
              (click)="mobileMenu = false"
            >
              ✕
            </button>
          </div>

          <p class="nav-label">WORKSPACE</p>

          <button
            class="nav-item"
            [class.active]="view === 'overview'"
            (click)="navigate('overview')"
          >
            <span>◫</span> Overview
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'projects'"
            (click)="navigate('projects')"
          >
            <span>◇</span> Projects
          </button>

          <p class="nav-label">WEBSITE</p>

          <button
            class="nav-item"
            [class.active]="view === 'skills'"
            (click)="navigate('skills')"
          >
            <span>✳</span> Skills
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'services'"
            (click)="navigate('services')"
          >
            <span>◈</span> Services
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'process'"
            (click)="navigate('process')"
          >
            <span>↳</span> Process Stages
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'pricing'"
            (click)="navigate('pricing')"
          >
            <span>₹</span> Pricing &amp; Policies
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'faqs'"
            (click)="navigate('faqs')"
          >
            <span>?</span> FAQs
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'testimonials'"
            (click)="navigate('testimonials')"
          >
            <span>♡</span> Testimonials
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'experiences'"
            (click)="navigate('experiences')"
          >
            <span>⏱</span> Experiences
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'team'"
            (click)="navigate('team')"
          >
            <span>◎</span> Team Members
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'profile'"
            (click)="navigate('profile')"
          >
          <span>⚙</span> Company Profile
          </button>

          <button
            class="nav-item"
            [class.active]="view === 'inquiries'"
            (click)="navigate('inquiries')"
          >
            <span>↗</span> Inquiries
          </button>

          @if (currentAdminRole === 'SUPER_ADMIN') {
            <p class="nav-label">ACCESS CONTROL</p>

            <button
              class="nav-item"
              [class.active]="view === 'administrators'"
              (click)="navigate('administrators')"
            >
              <span>⚙</span> Administrators
            </button>
          }

          <div class="sidebar-bottom">
            <div class="user-avatar">{{ brand.shortName.slice(0, 1) }}</div>
            <div>
              <strong>Administrator</strong>
              <small>{{ brand.shortName }} CMS</small>
            </div>
            <button
              class="logout-icon"
              title="Sign out"
              (click)="logout()"
            >
              ↗
            </button>
          </div>
        </aside>

        <main class="main-content">
          <header class="topbar">
            <button
              type="button"
              class="mobile-menu"
              aria-label="Toggle navigation menu"
              [attr.aria-expanded]="mobileMenu"
              aria-controls="admin-sidebar"
              (click)="mobileMenu = !mobileMenu"
            >
              ☰
            </button>

            <div>
              <p class="eyebrow">{{ brand.shortName }} / WORKSPACE</p>
              <h1>
                {{
                  view === 'overview' ? 'Overview' :
                  view === 'projects' ? 'Projects' :
                  view === 'skills' ? 'Skills' :
                  view === 'services' ? 'Services' :
                  view === 'process' ? 'Development Process' :
                  view === 'pricing' ? 'Pricing & Policies' :
                  view === 'faqs' ? 'FAQs' :
                  view === 'profile' ? 'Company Profile' :
                  view === 'team' ? 'Team Members' :
                  view === 'testimonials' ? 'Testimonials' :
                  view === 'experiences' ? 'Experiences' :
                  view === 'inquiries' ? 'Inquiries' :
                  view === 'administrators' ? 'Administrators' :
                  'Project editor'
                }}
              </h1>
            </div>

            <div class="topbar-right">
              <span class="online-dot"></span>
              <span>System connected</span>
              <div class="top-avatar">{{ brand.shortName.slice(0, 1) }}</div>
            </div>
          </header>

          @if (error) {
            <div class="alert error" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <span>{{ error }}</span>
              @if (conflictReloadPending) {
                <button
                  type="button"
                  class="secondary"
                  (click)="reloadConflictedView()"
                >
                  Reload latest version
                </button>
              }
            </div>
          }

          @if (success) {
            <div class="alert success">{{ success }}</div>
          }

          @if (view === 'overview') {
            <section class="welcome">
              <div>
                <p class="eyebrow">YOUR CONTROL ROOM</p>
                <h2>Build something<br />remarkable.</h2>
                <p>
                  Manage the work and content that powers the {{ brand.name }} website.
                </p>
                <button class="primary" (click)="openNewProject()">
                  ＋ Add a project
                </button>
              </div>
              <div class="welcome-symbol">✳</div>
            </section>

            <section class="stats-grid">
              <article class="stat-card">
                <span>TOTAL PROJECTS</span>
                <strong>{{ overviewProjectsTotal }}</strong>
                <small>{{ publishedCount }} published · {{ draftCount }} drafts</small>
              </article>

              <article class="stat-card">
                <span>FEATURED PROJECTS</span>
                <strong>{{ featuredCount }}</strong>
                <small>Highlighted projects</small>
              </article>

              <article class="stat-card">
                <span>TOTAL SKILLS</span>
                <strong>{{ skills.length }}</strong>
                <small>{{ publishedSkillsCount }} published</small>
              </article>

              <article class="stat-card">
                <span>TOTAL SERVICES</span>
                <strong>{{ services.length }}</strong>
                <small>{{ publishedServicesCount }} published</small>
              </article>

              <article class="stat-card">
                <span>TESTIMONIALS</span>
                <strong>{{ testimonials.length }}</strong>
                <small>{{ publishedTestimonialsCount }} published</small>
              </article>

              <article class="stat-card">
                <span>TOTAL INQUIRIES</span>
                <strong>{{ inquirySummary.total }}</strong>
                <small>{{ inquirySummary.newCount }} awaiting attention</small>
              </article>
            </section>

            <section class="section-heading">
              <div>
                <p class="eyebrow">CONTENT MANAGEMENT</p>
                <h2>Recent projects</h2>
              </div>
              <button
                class="secondary"
                (click)="navigate('projects')"
              >
                View all projects →
              </button>
            </section>

            @if (loading) {
              <div class="empty-state">Loading projects...</div>
            } @else if (projects.length === 0) {
              <div class="empty-state">
                No projects yet. Add your first project to get started.
              </div>
            } @else {
              <div class="project-list">
                @for (project of projects.slice(0, 5); track project.id) {
                  <div class="project-row">
                    <div class="project-thumb">
                      @if (project.thumbnailUrl) {
                        <img
                          [src]="assetUrl(project.thumbnailUrl)"
                          [alt]="project.title"
                        />
                      } @else {
                        <span>◇</span>
                      }
                    </div>

                    <div class="project-info">
                      <strong>{{ project.title }}</strong>
                      <small>{{ project.category || 'Uncategorized' }}</small>
                    </div>

                    <span
                      class="status"
                      [class.published]="project.status === 'PUBLISHED'"
                    >
                      {{ project.status }}
                    </span>

                    <button
                      class="text-button"
                      (click)="editProject(project)"
                    >
                      Edit
                    </button>
                  </div>
                }
              </div>
            }
          }

          <section class="section-heading">
  <div>
    <p class="eyebrow">COMMUNICATION</p>
    <h2>Recent inquiries</h2>
  </div>

  <button
    class="secondary"
    (click)="navigate('inquiries')"
  >
    View all inquiries →
  </button>
</section>

@if (overviewInquiries.length === 0) {
  <div class="empty-state">
    No inquiries received yet. Messages submitted through your contact form
    will appear here.
  </div>
} @else {
  <div class="project-list">
    @for (item of overviewInquiries; track item.id) {
      <div class="project-row">
        <div class="project-thumb">
          <span>✉</span>
        </div>

        <div class="project-info">
          <strong>{{ item.name }}</strong>
          <small>
            {{ item.subject || item.email }}
          </small>
        </div>

        <span
          class="status"
          [class.published]="item.status === 'REPLIED'"
        >
          {{ item.status }}
        </span>

        <button
          class="text-button"
          (click)="navigate('inquiries')"
        >
          View
        </button>
      </div>
    }
  </div>
}


          @if (view === 'projects') {
            <section class="section-heading project-toolbar">
              <div>
                <p class="eyebrow">YOUR PORTFOLIO CONTENT</p>
                <h2>All projects</h2>
                <p class="muted">
                  Create, edit and publish the projects displayed on your website.
                </p>
              </div>

              <button class="primary" (click)="openNewProject()">
                ＋ New project
              </button>
            </section>

            <div class="filter-bar">
              <input
                type="search"
                placeholder="Search projects..."
                [(ngModel)]="searchTerm"
                name="search"
              />

              <select
                [(ngModel)]="statusFilter"
                (ngModelChange)="onProjectStatusFilterChange()"
                name="statusFilter"
              >
                <option value="ALL">All statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Drafts</option>
              </select>

              <button class="secondary" (click)="loadProjects()">
                ↻ Refresh
              </button>
            </div>

            @if (loading) {
              <div class="empty-state">Loading projects...</div>
            } @else if (filteredProjects.length === 0) {
              <div class="empty-state">
                No matching projects found.
                <button
                  class="text-button"
                  (click)="openNewProject()"
                >
                  Create a project
                </button>
              </div>
            } @else {
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>PROJECT</th>
                      <th>CATEGORY</th>
                      <th>STATUS</th>
                      <th>FEATURED</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    @for (project of filteredProjects; track project.id) {
                      <tr>
                        <td>
                          <div class="table-project">
                            <div class="project-thumb small-thumb">
                              @if (project.thumbnailUrl) {
                                <img
                                  [src]="assetUrl(project.thumbnailUrl)"
                                  [alt]="project.title"
                                />
                              } @else {
                                ◇
                              }
                            </div>

                            <div>
                              <strong>{{ project.title }}</strong>
                              <small>{{ project.slug }}</small>
                            </div>
                          </div>
                        </td>

                        <td>{{ project.category || '—' }}</td>

                        <td>
                          <span
                            class="status"
                            [class.published]="project.status === 'PUBLISHED'"
                          >
                            {{ project.status }}
                          </span>
                        </td>

                        <td>{{ project.featured ? 'Yes' : 'No' }}</td>

                        <td>
                          <div class="actions">
                            <button
                              class="text-button"
                              (click)="editProject(project)"
                            >
                              Edit
                            </button>

                            <button
                              class="text-button"
                              (click)="toggleStatus(project)"
                            >
                              {{
                                project.status === 'PUBLISHED'
                                  ? 'Unpublish'
                                  : 'Publish'
                              }}
                            </button>

                            <button
                              class="danger-button"
                              (click)="deleteProject(project)"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="pagination-bar">
                <p class="result-count">
                  Showing {{ filteredProjects.length }} on page {{ projectPage + 1 }} of {{ Math.max(projectTotalPages, 1) }}
                  ({{ projectTotalElements }} total projects)
                </p>

                <div class="pagination-controls">
                  <select
                    aria-label="Projects per page"
                    [(ngModel)]="projectPageSize"
                    (ngModelChange)="onProjectPageSizeChange()"
                    name="projectPageSize"
                  >
                    <option [ngValue]="10">10 / page</option>
                    <option [ngValue]="20">20 / page</option>
                    <option [ngValue]="50">50 / page</option>
                  </select>

                  <button
                    type="button"
                    class="secondary"
                    (click)="changeProjectPage(-1)"
                    [disabled]="projectPage <= 0"
                  >
                    ← Prev
                  </button>

                  <button
                    type="button"
                    class="secondary"
                    (click)="changeProjectPage(1)"
                    [disabled]="projectTotalPages <= 1 || projectPage + 1 >= projectTotalPages"
                  >
                    Next →
                  </button>
                </div>
              </div>
            }
          }

          @if (view === 'editor') {
            <section class="editor-heading">
              <div>
                <p class="eyebrow">PROJECT MANAGEMENT</p>
                <h2>{{ editingId ? 'Edit project' : 'Create project' }}</h2>
                <p class="muted">
                  Enter the project details that will appear on your portfolio.
                </p>
              </div>

              <button
                class="secondary"
                (click)="navigate('projects')"
              >
                ← Back to projects
              </button>
            </section>

            <form class="editor-form" (ngSubmit)="saveProject()">
              <div class="form-panel">
                <h3>Basic information</h3>

                <div class="form-grid">
                  <div class="field">
                    <label>Project title *</label>
                    <input
                      name="title"
                      [(ngModel)]="form.title"
                      required
                      maxlength="160"
                      placeholder="e.g. Portfolio CMS"
                    />
                    @if (fieldErrors['title']) {
                      <small class="field-error">{{ fieldErrors['title'] }}</small>
                    }
                  </div>

                  <div class="field">
                    <label>URL slug *</label>
                    <input
                      name="slug"
                      [(ngModel)]="form.slug"
                      required
                      maxlength="180"
                      placeholder="portfolio-cms"
                    />
                    @if (fieldErrors['slug']) {
                      <small class="field-error">{{ fieldErrors['slug'] }}</small>
                    }
                  </div>

                  <div class="field full-field">
                    <label>Short description *</label>
                    <textarea
                      name="shortDescription"
                      [(ngModel)]="form.shortDescription"
                      required
                      maxlength="320"
                      rows="2"
                      placeholder="A short summary of this project"
                    ></textarea>
                    @if (fieldErrors['shortDescription']) {
                      <small class="field-error">{{ fieldErrors['shortDescription'] }}</small>
                    }
                  </div>

                  <div class="field full-field">
                    <label>Full description</label>
                    <textarea
                      name="fullDescription"
                      [(ngModel)]="form.fullDescription"
                      rows="5"
                      placeholder="Describe the project, its purpose and implementation..."
                    ></textarea>
                  </div>

                  <div class="field">
                    <label>Category</label>
                    <input
                      name="category"
                      [(ngModel)]="form.category"
                      placeholder="Full Stack Development"
                    />
                  </div>

                  <div class="field">
                    <label>Technologies</label>
                    <input
                      name="technologies"
                      [(ngModel)]="technologyText"
                      placeholder="Java, React, SQL Server"
                    />
                    <small>Separate technologies with commas.</small>
                  </div>
                </div>
              </div>

              <div class="form-panel">
                <h3>Case study details (optional)</h3>
                <p class="muted" style="margin-bottom: 14px;">
                  Structured details displayed on the public case study page. Leave blank for general portfolio items.
                </p>

                <div class="form-grid">
                  <div class="field">
                    <label>Client / Business Name</label>
                    <input
                      name="clientName"
                      [(ngModel)]="form.clientName"
                      maxlength="160"
                      placeholder="e.g. Acme Retail Pvt. Ltd."
                    />
                  </div>

                  <div class="field">
                    <label>Our Role</label>
                    <input
                      name="roleSummary"
                      [(ngModel)]="form.roleSummary"
                      maxlength="255"
                      placeholder="e.g. UI/UX Design, Full-Stack Engineering & Deployment"
                    />
                  </div>

                  <div class="field full-field">
                    <label>Problem Statement</label>
                    <textarea
                      name="problemStatement"
                      [(ngModel)]="form.problemStatement"
                      rows="3"
                      maxlength="10000"
                      placeholder="What business challenge or bottleneck did the client face?"
                    ></textarea>
                  </div>

                  <div class="field full-field">
                    <label>Solution Delivered</label>
                    <textarea
                      name="solutionSummary"
                      [(ngModel)]="form.solutionSummary"
                      rows="3"
                      maxlength="10000"
                      placeholder="How did our team architect and deliver the solution?"
                    ></textarea>
                  </div>

                  <div class="field full-field">
                    <label>Results / Outcome Metrics</label>
                    <textarea
                      name="outcomeMetrics"
                      [(ngModel)]="form.outcomeMetrics"
                      rows="3"
                      maxlength="10000"
                      placeholder="Verified outcomes, operational improvements, or launch milestones..."
                    ></textarea>
                    <small>Only enter verified outcomes and client-approved results.</small>
                  </div>
                </div>
              </div>

              <div class="form-panel">
                <h3>Project image</h3>

                <div class="image-upload-layout">
                  <div class="image-preview">
                    @if (imagePreview || form.thumbnailUrl) {
                      <img
                        [src]="imagePreview || assetUrl(form.thumbnailUrl)"
                        alt="Project preview"
                      />
                    } @else {
                      <div class="preview-placeholder">
                        ◇
                        <small>Image preview</small>
                      </div>
                    }
                  </div>

                  <div class="upload-controls">
                    <label>Thumbnail image</label>

                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      (change)="onFileSelected($event)"
                    />

                    <button
                      type="button"
                      class="secondary"
                      (click)="uploadImage()"
                      [disabled]="!selectedFile || uploading"
                    >
                      {{ uploading ? 'Uploading...' : 'Upload selected image' }}
                    </button>

                    <small>PNG, JPG or WEBP. Maximum size: 5 MB.</small>

                    <label>Or image URL</label>

                    <input
                      name="thumbnailUrl"
                      [(ngModel)]="form.thumbnailUrl"
                      (ngModelChange)="imagePreview = ''"
                      placeholder="https://... or /api/public/uploads/..."
                    />
                    @if (fieldErrors['thumbnailUrl']) {
                      <small class="field-error">{{ fieldErrors['thumbnailUrl'] }}</small>
                    }
                  </div>
                </div>
              </div>

              <div class="form-panel">
                <h3>Project gallery (optional, up to 10 screens)</h3>
                <p class="muted" style="margin-bottom: 12px;">
                  Add secondary screenshots shown on the case study page. Do not duplicate the main thumbnail.
                </p>

                <div class="gallery-toolbar">
                  <div class="field gallery-url-input">
                    <label>Gallery image URL</label>
                    <input
                      name="newGalleryImageUrl"
                      [(ngModel)]="newGalleryImageUrl"
                      placeholder="https://... or /api/public/uploads/..."
                    />
                  </div>

                  <div class="field gallery-url-input">
                    <label>Caption / Alt text</label>
                    <input
                      name="newGalleryAltText"
                      [(ngModel)]="newGalleryAltText"
                      maxlength="200"
                      placeholder="Dashboard analytics view"
                    />
                  </div>

                  <button
                    type="button"
                    class="secondary"
                    (click)="addGalleryImageByUrl()"
                    [disabled]="(form.images?.length || 0) >= 10 || !newGalleryImageUrl.trim()"
                  >
                    ＋ Add image
                  </button>

                  <label class="secondary" style="cursor: pointer; padding: 8px 12px; display: inline-flex; align-items: center;">
                    <span>{{ galleryUploading ? 'Uploading...' : 'Upload file' }}</span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      (change)="onGalleryFileSelected($event)"
                      [disabled]="galleryUploading || (form.images?.length || 0) >= 10"
                      style="display: none;"
                    />
                  </label>
                </div>

                @if ((form.images?.length || 0) > 0) {
                  <div class="gallery-list">
                    @for (img of form.images; track img.imageUrl; let i = $index) {
                      <div class="gallery-item-card">
                        <img
                          class="gallery-item-thumb"
                          [src]="assetUrl(img.imageUrl)"
                          [alt]="img.altText || 'Gallery image'"
                        />
                        <div class="gallery-item-fields">
                          <span class="gallery-item-url">{{ img.imageUrl }}</span>
                          <input
                            [name]="'galleryAlt_' + i"
                            [(ngModel)]="img.altText"
                            maxlength="200"
                            placeholder="Optional caption / alt text"
                          />
                        </div>
                        <div class="gallery-item-actions">
                          <button
                            type="button"
                            class="text-button"
                            (click)="moveGalleryImage(i, -1)"
                            [disabled]="i === 0"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            class="text-button"
                            (click)="moveGalleryImage(i, 1)"
                            [disabled]="i === (form.images?.length || 1) - 1"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            class="danger-button"
                            (click)="removeGalleryImage(i)"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>

              <div class="form-panel">
                <h3>Links and timeline</h3>

                <div class="form-grid">
                  <div class="field">
                    <label>Live project URL</label>
                    <input
                      name="liveUrl"
                      [(ngModel)]="form.liveUrl"
                      placeholder="https://..."
                    />
                  </div>

                  <div class="field">
                    <label>GitHub URL</label>
                    <input
                      name="githubUrl"
                      [(ngModel)]="form.githubUrl"
                      placeholder="https://github.com/..."
                    />
                  </div>

                  <div class="field">
                    <label>Start date</label>
                    <input
                      type="date"
                      name="startDate"
                      [(ngModel)]="form.startDate"
                    />
                  </div>

                  <div class="field">
                    <label>Completion date</label>
                    <input
                      type="date"
                      name="completionDate"
                      [(ngModel)]="form.completionDate"
                    />
                  </div>
                </div>
              </div>

              <div class="form-panel">
                <h3>Publishing settings</h3>

                <div class="form-grid">
                  <div class="field">
                    <label>Publication status</label>
                    <select
                      name="status"
                      [(ngModel)]="form.status"
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">Published</option>
                    </select>
                  </div>

                  <label class="check-field">
                    <input
                      type="checkbox"
                      name="featured"
                      [(ngModel)]="form.featured"
                    />
                    <span>Feature this project on the homepage</span>
                  </label>
                </div>
              </div>

              @if (error) {
                <div class="alert error" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                  <span>{{ error }}</span>
                  @if (conflictReloadPending) {
                    <button
                      type="button"
                      class="secondary"
                      (click)="reloadConflictedView()"
                    >
                      Reload latest version
                    </button>
                  }
                </div>
              }

              <div class="form-actions">
                <button
                  type="button"
                  class="secondary"
                  (click)="navigate('projects')"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  class="primary"
                  [disabled]="busy"
                >
                  {{
                    busy ? 'Saving...' :
                    editingId ? 'Save changes' :
                    'Create project'
                  }}
                </button>
              </div>
            </form>
          }

          @if (view === 'skills') {
            <section class="section-heading project-toolbar">
              <div>
                <p class="eyebrow">WEBSITE CONTENT</p>
                <h2>Manage skills</h2>
                <p class="muted">
                  Add and manage the skills displayed on your website.
                </p>
              </div>

              <button class="primary" (click)="openNewSkill()">
                ＋ Add skill
              </button>
            </section>

            <div class="filter-bar">
              <input
                type="search"
                placeholder="Search skills..."
                [(ngModel)]="skillSearchTerm"
                name="skillSearch"
              />

              <button class="secondary" (click)="loadSkills()">
                ↻ Refresh
              </button>
            </div>

            <div class="form-panel content-editor">
              <h3>Bulk import skills</h3>
              <p class="muted">
                Paste CSV data with columns:
                name, category, proficiency, displayOrder, published
              </p>

              <textarea
                name="skillBulkText"
                [(ngModel)]="skillBulkText"
                rows="6"
                placeholder="name,category,proficiency,displayOrder,published&#10;Java,Programming,70,1,true&#10;React,Frontend,65,2,true&#10;SQL,Database,70,3,false"
              ></textarea>

              <div class="form-actions">
                <button
                  class="secondary"
                  type="button"
                  (click)="skillBulkText = ''"
                >
                  Clear
                </button>

                <button
                  class="primary"
                  type="button"
                  (click)="importSkills()"
                  [disabled]="bulkImporting || !skillBulkText.trim()"
                >
                  {{ bulkImporting ? 'Importing...' : 'Import skills' }}
                </button>
              </div>
            </div>


                        @if (contentLoading) {
              <div class="empty-state">Loading skills...</div>
            } @else if (filteredSkills.length === 0) {
              <div class="empty-state">
                No skills found.
                <button
                  class="text-button"
                  (click)="openNewSkill()"
                >
                  Add a skill
                </button>
              </div>
            } @else {
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>SKILL</th>
                      <th>CATEGORY</th>
                      <th>PROFICIENCY</th>
                      <th>ORDER</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    @for (skill of filteredSkills; track skill.id) {
                      <tr>
                        <td><strong>{{ skill.name }}</strong></td>
                        <td>{{ skill.category || '—' }}</td>
                        <td>
                          {{
                            skill.proficiency == null
                              ? '—'
                              : skill.proficiency + '%'
                          }}
                        </td>
                        <td>{{ skill.displayOrder }}</td>

                        <td>
                          <span
                            class="status"
                            [class.published]="skill.published"
                          >
                            {{ skill.published ? 'PUBLISHED' : 'DRAFT' }}
                          </span>
                        </td>

                        <td>
                          <div class="actions">
                            <button
                              class="text-button"
                              (click)="editSkill(skill)"
                            >
                              Edit
                            </button>

                            <button
                              class="text-button"
                              (click)="toggleSkillStatus(skill)"
                            >
                              {{ skill.published ? 'Unpublish' : 'Publish' }}
                            </button>

                            <button
                              class="danger-button"
                              (click)="deleteSkill(skill)"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }

            @if (showSkillForm) {
              <div class="form-panel content-editor">
                <h3>
                  {{ editingSkillId ? 'Edit skill' : 'Add new skill' }}
                </h3>

                <form (ngSubmit)="saveSkill()">
                  <div class="form-grid">
                    <div class="field">
                      <label>Skill name *</label>
                      <input
                        name="skillName"
                        [(ngModel)]="skillForm.name"
                        required
                        maxlength="120"
                        placeholder="e.g. React"
                      />
                    </div>

                    <div class="field">
                      <label>Category</label>
                      <input
                        name="skillCategory"
                        [(ngModel)]="skillForm.category"
                        maxlength="120"
                        placeholder="e.g. Frontend"
                      />
                    </div>

                    <div class="field">
                      <label>Proficiency (0–100)</label>
                      <input
                        type="number"
                        name="skillProficiency"
                        [(ngModel)]="skillForm.proficiency"
                        min="0"
                        max="100"
                        placeholder="Optional"
                      />
                    </div>

                    <div class="field">
                      <label>Display order</label>
                      <input
                        type="number"
                        name="skillOrder"
                        [(ngModel)]="skillForm.displayOrder"
                      />
                    </div>

                    <label class="check-field">
                      <input
                        type="checkbox"
                        name="skillPublished"
                        [(ngModel)]="skillForm.published"
                      />
                      <span>Publish this skill on the website</span>
                    </label>
                  </div>

                  <div class="form-actions">
                    <button
                      type="button"
                      class="secondary"
                      (click)="cancelSkillForm()"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      class="primary"
                      [disabled]="busy"
                    >
                      {{
                        busy ? 'Saving...' :
                        editingSkillId ? 'Save changes' :
                        'Add skill'
                      }}
                    </button>
                  </div>
                </form>
              </div>
            }
          }

          @if (view === 'services') {
            <section class="section-heading project-toolbar">
              <div>
                <p class="eyebrow">WEBSITE CONTENT</p>
                <h2>Manage services</h2>
                <p class="muted">
                  Manage the services displayed on your website.
                </p>
              </div>

              <button
                type="button"
                class="primary"
                (click)="openNewService()"
              >
                + Add service
              </button>
            </section>

            <div class="filter-bar">
              <input
                type="search"
                placeholder="Search services..."
                [(ngModel)]="serviceSearchTerm"
                name="serviceSearch"
              />

              <button class="secondary" (click)="loadServices()">
                ↻ Refresh
              </button>
            </div>

            <div class="form-panel content-editor">
              <h3>Bulk import services</h3>
              <p class="muted">
                Paste CSV data with columns:
                title, description, icon, displayOrder, published
              </p>

              <textarea
  class="bulk-import-textarea"
  name="serviceBulkText"
  [(ngModel)]="serviceBulkText"
  rows="7"
  placeholder="title,description,icon,displayOrder,published&#10;Web Development,Building responsive websites,Code2,1,true&#10;Backend Development,Building REST APIs,Server,2,true"
></textarea>

              <div class="form-actions">
                <button
                  class="secondary"
                  type="button"
                  (click)="serviceBulkText = ''"
                >
                  Clear
                </button>

                <button
                  class="primary"
                  type="button"
                  (click)="importServices()"
                  [disabled]="bulkImporting || !serviceBulkText.trim()"
                >
                  {{ bulkImporting ? 'Importing...' : 'Import services' }}
                </button>
              </div>
            </div>

            @if (contentLoading) {
  <div class="empty-state">Loading services...</div>
} @else if (filteredServices.length === 0) {
  <div class="empty-state">
    No services found.
    <button class="text-button" (click)="openNewService()">
      Add a service
    </button>
  </div>
} @else {
  <div class="table-wrap">
    <table class="services-table">
      <thead>
        <tr>
          <th>SERVICE DETAILS</th>
          <th>ICON</th>
          <th>ORDER</th>
          <th>STATUS</th>
          <th>ACTIONS</th>
        </tr>
      </thead>

      <tbody>
        @for (service of filteredServices; track service.id) {
          <tr>
            <td class="service-details-cell">
              <div class="service-info">
                <strong class="service-title">
                  {{ service.title }}
                </strong>
                <p class="service-description">
                  {{ service.description }}
                </p>
              </div>
            </td>

            <td>
              <span class="service-icon-label">
                {{ service.icon || '—' }}
              </span>
            </td>

            <td>
              <span class="service-order">
                {{ service.displayOrder }}
              </span>
            </td>

            <td>
              <span
                class="status"
                [class.published]="service.published"
              >
                {{ service.published ? 'PUBLISHED' : 'DRAFT' }}
              </span>
            </td>

            <td>
              <div class="actions service-actions">
                <button
                  type="button"
                  class="text-button"
                  (click)="editService(service)"
                >
                  Edit
                </button>

                <button
                  class="text-button"
                  (click)="toggleServiceStatus(service)"
                >
                  {{ service.published ? 'Unpublish' : 'Publish' }}
                </button>

                <button
                  class="danger-button"
                  (click)="deleteService(service)"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        }
      </tbody>
    </table>
  </div>
}

@if (showServiceForm) {
  <div
  #serviceEditor
  class="form-panel content-editor service-editor"
>
    <div class="service-editor-heading">
      <div>
        <h3>
          {{ editingServiceId ? 'Edit service' : 'Add new service' }}
        </h3>
        <p class="muted">
          Define the service details displayed on your portfolio.
        </p>
      </div>
    </div>

    <form (ngSubmit)="saveService()">
      <div class="form-grid">
        <div class="field">
          <label>Service title *</label>
          <input
            name="serviceTitle"
            [(ngModel)]="serviceForm.title"
            required
            maxlength="160"
            placeholder="e.g. Website Development"
          />
        </div>

        <div class="field">
          <label>URL slug (optional auto-generated)</label>
          <input
            name="serviceSlug"
            [(ngModel)]="serviceForm.slug"
            maxlength="160"
            placeholder="website-development"
          />
        </div>

        <div class="field full-field">
          <label>Short summary (cards)</label>
          <input
            name="serviceShortDesc"
            [(ngModel)]="serviceForm.shortDescription"
            maxlength="500"
            placeholder="Concise one-line business value summary..."
          />
        </div>

        <div class="field full-field">
          <label>Description *</label>
          <textarea
            name="serviceDescription"
            [(ngModel)]="serviceForm.description"
            required
            rows="3"
            placeholder="Describe what this service includes..."
          ></textarea>
        </div>

        <div class="field full-field">
          <label>Overview details (Service detail page)</label>
          <textarea
            name="serviceOverview"
            [(ngModel)]="serviceForm.overviewDetails"
            rows="4"
            placeholder="Detailed scope, technical fit, and commercial benefits..."
          ></textarea>
        </div>

        <div class="field full-field">
          <label>Who this is for (Target audience)</label>
          <input
            name="serviceAudience"
            [(ngModel)]="serviceForm.targetAudience"
            maxlength="500"
            placeholder="e.g. Growing service businesses, startups, and consulting teams."
          />
        </div>

        <div class="field">
          <label>Key features (one per line)</label>
          <textarea
            name="serviceFeaturesText"
            [(ngModel)]="serviceFeaturesText"
            rows="4"
            placeholder="Responsive mobile-first layout&#10;CMS content management&#10;SEO & speed tuning"
          ></textarea>
        </div>

        <div class="field">
          <label>Deliverables included (one per line)</label>
          <textarea
            name="serviceDeliverablesText"
            [(ngModel)]="serviceDeliverablesText"
            rows="4"
            placeholder="Production website&#10;Admin CMS panel&#10;45 days post-deploy support"
          ></textarea>
        </div>

        <div class="field">
          <label>Starting price label</label>
          <input
            name="servicePriceLabel"
            [(ngModel)]="serviceForm.startingPriceLabel"
            maxlength="120"
            placeholder="e.g. Starting ₹4,000 or Custom Quote"
          />
        </div>

        <div class="field">
          <label>Estimated timeline</label>
          <input
            name="serviceTimeline"
            [(ngModel)]="serviceForm.deliveryTimeline"
            maxlength="120"
            placeholder="e.g. 2 - 4 weeks"
          />
        </div>

        <div class="field">
          <label>CTA label</label>
          <input
            name="serviceCtaLabel"
            [(ngModel)]="serviceForm.ctaLabel"
            maxlength="80"
            placeholder="Explore Service"
          />
        </div>

        <div class="field">
          <label>Icon identifier</label>
          <input
            name="serviceIcon"
            [(ngModel)]="serviceForm.icon"
            maxlength="100"
            placeholder="e.g. globe, layers, code, wrench, palette"
          />
          <small>
            Supported: globe, layers, code, wrench, palette, smartphone, database, shield, cloud.
          </small>
        </div>

        <div class="field">
          <label>Display order</label>
          <input
            type="number"
            name="serviceOrder"
            [(ngModel)]="serviceForm.displayOrder"
          />
        </div>

        <label class="check-field">
          <input
            type="checkbox"
            name="servicePublished"
            [(ngModel)]="serviceForm.published"
          />
          <span>Publish this service on the website</span>
        </label>
      </div>

      <div class="form-actions">
        <button
          type="button"
          class="secondary"
          (click)="cancelServiceForm()"
        >
          Cancel
        </button>

        <button
          type="submit"
          class="primary"
          [disabled]="busy"
        >
          {{
            busy ? 'Saving...' :
            editingServiceId ? 'Save changes' :
            'Add service'
          }}
        </button>
      </div>
    </form>
  </div>
}
          }
          @if (view === 'profile') {
  <section class="section-heading">
    <div>
      <p class="eyebrow">COMPANY IDENTITY &amp; CONTACT</p>
      <h2>Manage company profile</h2>
      <p class="muted">
        Update {{ brand.name }} company messaging, WhatsApp contact, business hours, and branding.
      </p>
    </div>
  </section>

  @if (contentLoading) {
    <div class="empty-state">Loading company profile...</div>
  } @else {
    <div class="form-panel content-editor">
      <form (ngSubmit)="saveProfile()">

        <h3>Company identity</h3>

        <div class="form-grid">
          <div class="field">
            <label>Company / Brand name *</label>
            <input
              name="profileName"
              [(ngModel)]="profileForm.name"
              required
              maxlength="160"
              [placeholder]="brand.name"
            />
          </div>

          <div class="field">
            <label>Primary headline</label>
            <input
              name="profileHeadline"
              [(ngModel)]="profileForm.headline"
              maxlength="255"
              placeholder="e.g. Software Development & Digital Solutions"
            />
          </div>

          <div class="field full-field">
            <label>Company tagline</label>
            <input
              name="profileCompanyTagline"
              [(ngModel)]="profileForm.companyTagline"
              maxlength="255"
              placeholder="Practical software systems engineered to move businesses forward."
            />
          </div>

          <div class="field full-field">
            <label>Short overview / Bio</label>
            <textarea
              name="profileBio"
              [(ngModel)]="profileForm.bio"
              rows="4"
              placeholder="Write a concise company overview shown on the homepage..."
            ></textarea>
          </div>

          <div class="field full-field">
            <label>About {{ brand.name }} company story (About Us page)</label>
            <textarea
              name="profileCompanyStory"
              [(ngModel)]="profileForm.companyStory"
              rows="5"
              placeholder="Share your team's founding focus, engineering standards, and how your team works with clients..."
            ></textarea>
          </div>

          <div class="field">
            <label>Location</label>
            <input
              name="profileLocation"
              [(ngModel)]="profileForm.location"
              placeholder="e.g. India / Remote Global"
            />
          </div>

          <div class="field">
            <label>Footer tagline</label>
            <input
              name="profileFooterTagline"
              [(ngModel)]="profileForm.footerTagline"
              maxlength="255"
              placeholder="Digital experiences, thoughtfully built."
            />
          </div>
        </div>

        <h3>Contact, WhatsApp &amp; Support SLA</h3>

        <div class="form-grid">
          <div class="field">
            <label>Primary Email</label>
            <input
              type="email"
              name="profileEmail"
              [(ngModel)]="profileForm.email"
              placeholder="hello@example.com"
            />
          </div>

          <div class="field">
            <label>Support Email</label>
            <input
              type="email"
              name="profileSupportEmail"
              [(ngModel)]="profileForm.supportEmail"
              placeholder="support@example.com"
            />
          </div>

          <div class="field">
            <label>Phone</label>
            <input
              name="profilePhone"
              [(ngModel)]="profileForm.phone"
              maxlength="50"
              placeholder="+91 ..."
            />
          </div>

          <div class="field">
            <label>WhatsApp Number (international digits e.g. +919876543210)</label>
            <input
              name="profileWhatsappNumber"
              [(ngModel)]="profileForm.whatsappNumber"
              maxlength="30"
              placeholder="+919876543210"
            />
          </div>

          <div class="field">
            <label>Business Hours</label>
            <input
              name="profileBusinessHours"
              [(ngModel)]="profileForm.businessHours"
              maxlength="160"
              placeholder="Mon - Sat, 10:00 AM - 7:00 PM IST"
            />
          </div>

          <div class="field">
            <label>Response SLA</label>
            <input
              name="profileResponseSla"
              [(ngModel)]="profileForm.responseSla"
              maxlength="160"
              placeholder="Within 1 business day"
            />
          </div>
        </div>

        <h3>Branding &amp; external links</h3>

        <div class="form-grid">
          <div class="field full-field">
            <label>Company Logo URL (optional)</label>
            <input
              name="profileLogoUrl"
              [(ngModel)]="profileForm.logoUrl"
              placeholder="https://res.cloudinary.com/..."
            />
          </div>

          <div class="field full-field">
            <label>Profile image URL</label>
            <input
              name="profileAvatar"
              [(ngModel)]="profileForm.avatarUrl"
              placeholder="https://..."
            />
          </div>

          <div class="field full-field">
            <label>Company deck / Resume URL</label>
            <input
              name="profileResume"
              [(ngModel)]="profileForm.resumeUrl"
              placeholder="https://..."
            />
          </div>

          <div class="field">
            <label>GitHub URL</label>
            <input
              name="profileGithub"
              [(ngModel)]="profileForm.githubUrl"
              placeholder="https://github.com/..."
            />
          </div>

          <div class="field">
            <label>LinkedIn URL</label>
            <input
              name="profileLinkedin"
              [(ngModel)]="profileForm.linkedinUrl"
              placeholder="https://linkedin.com/in/..."
            />
          </div>

          <div class="field full-field">
            <label>Personal website URL</label>
            <input
              name="profileWebsite"
              [(ngModel)]="profileForm.websiteUrl"
              placeholder="https://..."
            />
            @if (fieldErrors['websiteUrl']) {
              <small class="field-error">{{ fieldErrors['websiteUrl'] }}</small>
            }
          </div>
        </div>

        <h3>About page pillars (optional, up to 4 cards)</h3>

        <div class="pillars-editor-grid">
          @for (pillar of profilePillars; track $index; let i = $index) {
            <div class="pillar-editor-card">
              <div class="field">
                <label>Pillar {{ pillar.code }} Title</label>
                <input
                  [name]="'pillarTitle_' + i"
                  [(ngModel)]="pillar.title"
                  maxlength="120"
                  placeholder="e.g. Transparent INR Scoping"
                />
              </div>
              <div class="field">
                <label>Description</label>
                <textarea
                  [name]="'pillarDesc_' + i"
                  [(ngModel)]="pillar.description"
                  rows="2"
                  maxlength="500"
                  placeholder="Concise explanation shown on the About page..."
                ></textarea>
              </div>
            </div>
          }
        </div>

        <div class="form-actions">
          <button
            type="submit"
            class="primary"
            [disabled]="busy"
          >
            {{ busy ? 'Saving...' : 'Save profile' }}
          </button>
        </div>
      </form>
    </div>
  }
}

@if (view === 'testimonials') {
  <section class="section-heading">
    <div>
      <p class="eyebrow">WEBSITE CONTENT</p>
      <h2>Manage testimonials</h2>
      <p class="muted">Manage feedback shared by your clients and collaborators.</p>
    </div>

    <button
      class="primary"
      type="button"
      (click)="startTestimonialCreate()"
    >
      Add testimonial
    </button>
  </section>

  @if (showTestimonialForm) {
    <div class="form-panel content-editor">
      <h3>{{ editingTestimonialId ? 'Edit testimonial' : 'New testimonial' }}</h3>

      <form (ngSubmit)="saveTestimonial()">
        <div class="form-grid">
          <div class="field">
            <label>Name *</label>
            <input
              name="testimonialName"
              [(ngModel)]="testimonialForm.name"
              required
              maxlength="160"
              placeholder="Person's name"
            />
          </div>

          <div class="field">
            <label>Role</label>
            <input
              name="testimonialRole"
              [(ngModel)]="testimonialForm.role"
              maxlength="160"
              placeholder="e.g. Product Manager"
            />
          </div>

          <div class="field">
            <label>Company</label>
            <input
              name="testimonialCompany"
              [(ngModel)]="testimonialForm.company"
              maxlength="160"
              placeholder="Company name"
            />
          </div>

          <div class="field">
            <label>Display order</label>
            <input
              type="number"
              name="testimonialOrder"
              [(ngModel)]="testimonialForm.displayOrder"
              required
            />
          </div>

          <div class="field">
            <label>Format *</label>
            <select name="testimonialMediaType" [(ngModel)]="testimonialForm.mediaType">
              <option value="WRITTEN">Written Review</option>
              <option value="VIDEO">Video Testimonial</option>
            </select>
          </div>

          <div class="field">
            <label>Related Project Title</label>
            <input
              name="testimonialProjectTitle"
              [(ngModel)]="testimonialForm.projectTitle"
              maxlength="160"
              placeholder="e.g. Commerce Storefront"
            />
          </div>

          @if (testimonialForm.mediaType === 'VIDEO') {
            <div class="field full-field">
              <label>Video URL (YouTube / Vimeo / MP4) *</label>
              <input
                type="url"
                name="testimonialVideoUrl"
                [(ngModel)]="testimonialForm.videoUrl"
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>

            <div class="field full-field">
              <label>Video Poster / Thumbnail URL</label>
              <input
                name="testimonialThumbUrl"
                [(ngModel)]="testimonialForm.thumbnailUrl"
                placeholder="https://res.cloudinary.com/..."
              />
            </div>
          }

          <div class="field full-field">
            <label>{{ testimonialForm.mediaType === 'VIDEO' ? 'Summary Quote / Caption (optional)' : 'Testimonial *' }}</label>
            <textarea
              name="testimonialContent"
              [(ngModel)]="testimonialForm.content"
              rows="5"
              [required]="testimonialForm.mediaType !== 'VIDEO'"
              placeholder="Enter the actual feedback..."
            ></textarea>
          </div>

          <div class="field full-field">
            <label>Avatar image URL</label>
            <input
              name="testimonialAvatar"
              [(ngModel)]="testimonialForm.avatarUrl"
              placeholder="https://..."
            />
          </div>

          <div class="field full-field">
            <label>
              <input
                type="checkbox"
                name="testimonialPublished"
                [(ngModel)]="testimonialForm.published"
              />
              Publish testimonial
            </label>
          </div>
        </div>

        <div class="form-actions">
          <button class="secondary" type="button" (click)="cancelTestimonialEdit()">
            Cancel
          </button>

          <button class="primary" type="submit" [disabled]="busy">
            {{ busy ? 'Saving...' : 'Save testimonial' }}
          </button>
        </div>
      </form>
    </div>
  }

  <div class="filter-bar">
    <input
      name="testimonialSearch"
      [(ngModel)]="testimonialSearchTerm"
      placeholder="Search testimonials..."
    />

    <select name="testimonialFilter" [(ngModel)]="testimonialFilter">
      <option value="ALL">All testimonials</option>
      <option value="PUBLISHED">Published</option>
      <option value="DRAFT">Unpublished</option>
    </select>
  </div>


@if (contentLoading) {
  <div class="empty-state">Loading testimonials...</div>
} @else if (filteredTestimonials.length === 0) {
  <div class="empty-state">
    <h3>No testimonials found</h3>
    <p>Add genuine feedback or adjust your search filters.</p>
  </div>
} @else {
  <div class="testimonial-list">
    @for (item of filteredTestimonials; track item.id) {
      <article class="testimonial-card">

        <div class="testimonial-card-main">

          <div class="testimonial-quote-icon">
            <span>“</span>
          </div>

          <h3>{{ item.name }}</h3>

          <p class="muted">
            {{ item.mediaType === 'VIDEO' ? '[VIDEO] ' : '[WRITTEN] ' }}
            {{ item.role || 'No role specified' }}
            {{ item.company ? ' · ' + item.company : '' }}
            {{ item.projectTitle ? ' · Project: ' + item.projectTitle : '' }}
          </p>

          @if (item.content) {
            <p class="testimonial-content">
              {{ item.content }}
            </p>
          } @else if (item.videoUrl) {
            <p class="testimonial-content muted">Video link: {{ item.videoUrl }}</p>
          }

          <small class="testimonial-order">
            Display order: {{ item.displayOrder }}
          </small>

        </div>

        <div class="testimonial-card-actions">

          <span
            class="status-badge"
            [class.published]="item.published"
          >
            {{ item.published ? 'Published' : 'Draft' }}
          </span>

          <button
            class="secondary"
            type="button"
            (click)="editTestimonial(item)"
          >
            Edit
          </button>

          <button
            class="secondary"
            type="button"
            (click)="toggleTestimonialStatus(item)"
          >
            {{ item.published ? 'Unpublish' : 'Publish' }}
          </button>

          <button
            class="danger"
            type="button"
            (click)="deleteTestimonial(item)"
          >
            Delete
          </button>

        </div>

      </article>
    }
  </div>
}
}

@if (view === 'inquiries') {
  <section class="inquiry-page">

    <div class="inquiry-toolbar">
      <input
        type="text"
        [(ngModel)]="inquirySearchTerm"
        (ngModelChange)="onInquirySearchChange()"
        placeholder="Search by name, email, company, package or subject..."
      />

      <select
        [(ngModel)]="inquiryTypeFilter"
        (ngModelChange)="onInquiryFilterChange()"
      >
        <option value="ALL">All types</option>
        <option value="QUOTE">Quote requests</option>
        <option value="GENERAL">General inquiries</option>
      </select>

      <select
        [(ngModel)]="inquiryFilter"
        (ngModelChange)="onInquiryFilterChange()"
      >
        <option value="ALL">All statuses</option>
        <option value="NEW">New</option>
        <option value="READ">Read</option>
        <option value="REPLIED">Replied</option>
      </select>
    </div>

    <div class="inquiry-summary">
      <div class="inquiry-stat">
        <span>Total</span>
        <strong>{{ inquirySummary.total }}</strong>
      </div>
      <div class="inquiry-stat">
        <span>Quotes</span>
        <strong>{{ inquirySummary.quotes }}</strong>
      </div>
      <div class="inquiry-stat">
        <span>New</span>
        <strong>{{ inquirySummary.newCount }}</strong>
      </div>
      <div class="inquiry-stat">
        <span>Read</span>
        <strong>{{ inquirySummary.readCount }}</strong>
      </div>
      <div class="inquiry-stat">
        <span>Replied</span>
        <strong>{{ inquirySummary.repliedCount }}</strong>
      </div>
    </div>

    @if (contentLoading) {
      <div class="empty-state">Loading inquiries...</div>
    } @else if (inquiries.length === 0) {
      <div class="empty-state">
        <h3>No inquiries found</h3>
        <p>Messages and quote requests submitted through your website will appear here.</p>
      </div>
    } @else {
      <div class="inquiry-list">

        @for (item of inquiries; track item.id) {
          <article
            class="inquiry-card"
            [class.inquiry-selected]="selectedInquiryId === item.id"
          >

            <div class="inquiry-card-header">
              <div>
                <h3>{{ item.name }}</h3>
                <a [href]="'mailto:' + item.email">
                  {{ item.email }}
                </a>
                @if (item.companyName) {
                  <small style="display:block;color:#64748b;margin-top:2px;">
                    Company: {{ item.companyName }}
                  </small>
                }
              </div>

              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="inquiry-status" style="background:rgba(59,130,246,0.12);color:#2563eb;">
                  {{ item.inquiryType === 'QUOTE' ? 'QUOTE' : 'GENERAL' }}
                </span>
                <span
                  class="inquiry-status"
                  [class.status-new]="item.status === 'NEW'"
                  [class.status-read]="item.status === 'READ'"
                  [class.status-replied]="item.status === 'REPLIED'"
                >
                  {{ item.status }}
                </span>
              </div>
            </div>

            <h4>{{ item.subject || 'No subject' }}</h4>

            @if (item.inquiryType === 'QUOTE') {
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-size:12px;color:#475569;">
                @if (item.projectCategory) {
                  <span>Category: <strong>{{ item.projectCategory }}</strong></span>
                }
                @if (item.selectedPackage) {
                  <span>• Package: <strong>{{ item.selectedPackage }}</strong></span>
                }
                @if (item.budgetRange) {
                  <span>• Budget: <strong>{{ item.budgetRange }}</strong></span>
                }
                @if (item.targetTimeline) {
                  <span>• Timeline: <strong>{{ item.targetTimeline }}</strong></span>
                }
              </div>
            }

            <p class="inquiry-message">
              {{ item.message }}
            </p>

            <small class="inquiry-date">
              Received: {{ item.createdAt | date:'medium' }}
            </small>

            <div class="inquiry-actions">

              <button
                class="secondary"
                type="button"
                (click)="selectedInquiryId = selectedInquiryId === item.id ? '' : item.id"
              >
                {{ selectedInquiryId === item.id ? 'Hide details' : 'Details' }}
              </button>

              @if (item.status !== 'NEW') {
                <button
                  class="secondary"
                  type="button"
                  (click)="updateInquiryStatus(item, 'NEW')"
                >
                  Mark new
                </button>
              }

              @if (item.status !== 'READ') {
                <button
                  class="secondary"
                  type="button"
                  (click)="updateInquiryStatus(item, 'READ')"
                >
                  Mark read
                </button>
              }

              @if (item.status !== 'REPLIED') {
                <button
                  class="secondary"
                  type="button"
                  (click)="updateInquiryStatus(item, 'REPLIED')"
                >
                  Mark replied
                </button>
              }

              <a class="inquiry-reply" [href]="'mailto:' + item.email">
                Reply by email ↗
              </a>

              <button
                class="danger"
                type="button"
                (click)="deleteInquiry(item)"
              >
                Delete
              </button>

            </div>

            @if (selectedInquiryId === item.id) {
              <div class="inquiry-details">
                <span>Full message & requirements</span>
                <p>{{ item.projectRequirements || item.message }}</p>

                @if (item.phone || item.preferredContactMethod || item.websiteOrReferenceUrl) {
                  <div style="display:grid;gap:6px;margin:10px 0;font-size:13px;">
                    @if (item.phone) {
                      <div><strong>Phone / WhatsApp:</strong> {{ item.phone }}</div>
                    }
                    @if (item.preferredContactMethod) {
                      <div><strong>Preferred Contact:</strong> {{ item.preferredContactMethod }}</div>
                    }
                    @if (isSafeUrl(item.websiteOrReferenceUrl)) {
                      <div>
                        <strong>Reference URL:</strong>
                        <a [href]="item.websiteOrReferenceUrl!" target="_blank" rel="noopener noreferrer">
                          {{ item.websiteOrReferenceUrl }}
                        </a>
                      </div>
                    }
                  </div>
                }

                <div style="margin-top:12px;display:grid;gap:8px;">
                  <label style="font-size:12px;font-weight:600;color:#475569;">Internal team notes</label>
                  <textarea
                    rows="3"
                    [(ngModel)]="inquiryNotesDraft[item.id]"
                    placeholder="Record call outcomes, scope estimate, or follow-up date..."
                  ></textarea>
                  <div>
                    <button
                      type="button"
                      class="secondary"
                      [disabled]="busy"
                      (click)="saveInquiryNotes(item)"
                    >
                      Save notes
                    </button>
                  </div>
                </div>

                <small>Last updated: {{ item.updatedAt | date:'medium' }}</small>
              </div>
            }

          </article>
        }

      </div>

      <div class="pagination-bar">
        <p class="result-count">
          Showing {{ inquiries.length }} on page {{ inquiryPage + 1 }} of {{ Math.max(inquiryTotalPages, 1) }}
          ({{ inquiryTotalElements }} matching inquiries)
        </p>

        <div class="pagination-controls">
          <select
            aria-label="Inquiries per page"
            [(ngModel)]="inquiryPageSize"
            (ngModelChange)="onInquiryPageSizeChange()"
            name="inquiryPageSize"
          >
            <option [ngValue]="10">10 / page</option>
            <option [ngValue]="20">20 / page</option>
            <option [ngValue]="50">50 / page</option>
          </select>

          <button
            type="button"
            class="secondary"
            (click)="changeInquiryPage(-1)"
            [disabled]="inquiryPage <= 0"
          >
            ← Prev
          </button>

          <button
            type="button"
            class="secondary"
            (click)="changeInquiryPage(1)"
            [disabled]="inquiryTotalPages <= 1 || inquiryPage + 1 >= inquiryTotalPages"
          >
            Next →
          </button>
        </div>
      </div>
    }

  </section>
}
          @if (view === 'experiences') {
            <app-experiences-panel />
          }
          @if (view === 'team') {
            <app-team-members-panel />
          }
          @if (view === 'process') {
            <app-process-steps-panel />
          }
          @if (view === 'pricing') {
            <app-pricing-policies-panel />
          }
          @if (view === 'faqs') {
            <app-faqs-panel />
          }
          @if (view === 'administrators' && currentAdminRole === 'SUPER_ADMIN') {
            <section class="administrator-page">

              <div class="administrator-intro">
                <div>
                  <h2>Administrator management</h2>
                  <p>Control who can access the {{ brand.name }} administration workspace.</p>
                </div>
                <span class="administrator-role-note">SUPER ADMIN ACCESS</span>
              </div>

              <div class="administrator-layout">

                <form
                  class="administrator-create-card"
                  (ngSubmit)="createAdministrator()"
                >
                  <div class="administrator-card-heading">
                    <h3>Create administrator</h3>
                    <p>New accounts receive standard Admin permissions.</p>
                  </div>

                  <label for="administratorEmail">Email address</label>
                  <input
                    id="administratorEmail"
                    type="email"
                    name="administratorEmail"
                    [(ngModel)]="administratorEmail"
                    placeholder="admin@example.com"
                    autocomplete="off"
                    maxlength="255"
                    required
                  />
                  @if (fieldErrors['email']) {
                    <small class="field-error">{{ fieldErrors['email'] }}</small>
                  }

                  <label for="administratorPassword">Temporary password</label>
                  <input
                    id="administratorPassword"
                    type="password"
                    name="administratorPassword"
                    [(ngModel)]="administratorPassword"
                    placeholder="At least 12 characters"
                    autocomplete="new-password"
                    minlength="12"
                    maxlength="64"
                    required
                  />
                  @if (fieldErrors['password']) {
                    <small class="field-error">{{ fieldErrors['password'] }}</small>
                  }

                  <p class="administrator-help">
                    Share the password securely with the new administrator.
                    It will not be displayed again after account creation.
                  </p>

                  <button
                    type="submit"
                    class="administrator-primary-button"
                    [disabled]="
                      administratorSaving ||
                      !administratorEmail.trim() ||
                      administratorPassword.length < 12 ||
                      administratorPassword.length > 64
                    "
                  >
                    {{ administratorSaving ? 'Creating...' : 'Create administrator' }}
                  </button>
                </form>

                <div class="administrator-list-card">
                  <div class="administrator-card-heading administrator-list-heading">
                    <div>
                      <h3>Administrator accounts</h3>
                      <p>Review roles and account access status.</p>
                    </div>

                    <button
                      type="button"
                      class="administrator-refresh-button"
                      (click)="loadAdministrators()"
                      [disabled]="administratorLoading"
                    >
                      {{ administratorLoading ? 'Loading...' : 'Refresh' }}
                    </button>
                  </div>

                  @if (administratorLoading) {
                    <div class="administrator-empty">
                      Loading administrator accounts...
                    </div>
                  } @else if (administrators.length === 0) {
                    <div class="administrator-empty">
                      No administrator accounts found.
                    </div>
                  } @else {
                    <div class="administrator-table-wrap">
                      <table class="administrator-table">
                        <thead>
                          <tr>
                            <th>Account</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Created</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (admin of administrators; track admin.id) {
                            <tr>
                              <td>
                                <strong>{{ admin.email }}</strong>
                                @if (
                                  admin.email.toLowerCase() ===
                                  currentAdminEmail.toLowerCase()
                                ) {
                                  <small class="administrator-you-label">
                                    Current account
                                  </small>
                                }
                              </td>
                              <td>
                                <span class="administrator-role">
                                  {{ admin.role }}
                                </span>
                              </td>
                              <td>
                                <span
                                  class="administrator-status"
                                  [class.is-enabled]="admin.enabled"
                                  [class.is-disabled]="!admin.enabled"
                                >
                                  {{ admin.enabled ? 'Active' : 'Disabled' }}
                                </span>
                              </td>
                              <td>{{ admin.createdAt | date:'mediumDate' }}</td>
                              <td>
                                <button
                                  type="button"
                                  class="administrator-status-button"
                                  [class.disable-action]="admin.enabled"
                                  [disabled]="
                                    admin.enabled &&
                                    admin.email.toLowerCase() ===
                                    currentAdminEmail.toLowerCase()
                                  "
                                  (click)="toggleAdministratorStatus(admin)"
                                >
                                  {{ admin.enabled ? 'Disable' : 'Enable' }}
                                </button>
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </div>

              </div>
            </section>
          }

          <footer class="footer">
            {{ brand.name }} CMS · Private administration workspace
          </footer>
        </main>
      </div>
    }
  `, styleUrl: './app.component.css'
})
export class AppComponent {
  readonly brand = ADMIN_BRAND;

  @ViewChild('serviceEditor')
  serviceEditor?: ElementRef<HTMLElement>;
  token = localStorage.getItem('velanture_admin_token') || '';
  currentAdminEmail = '';
  currentAdminRole = '';

  administrators: Administrator[] = [];
  administratorEmail = '';
  administratorPassword = '';
  administratorLoading = false;
  administratorSaving = false;

  email = '';
  password = '';

  view:
  | 'overview'
  | 'projects'
  | 'editor'
  | 'skills'
  | 'services'
  | 'process'
  | 'pricing'
  | 'faqs'
  | 'profile'
  | 'team'
  | 'testimonials'
  | 'experiences'
  | 'inquiries'
  | 'administrators' = 'overview';

  mobileMenu = false;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileMenu) {
      this.mobileMenu = false;
    }
  }

  readonly Math = Math;

  projects: Project[] = [];
  overviewProjects: Project[] = [];
  overviewProjectsTotal = 0;
  projectPage = 0;
  projectPageSize = 10;
  projectTotalElements = 0;
  projectTotalPages = 0;
  skills: Skill[] = [];
  services: ServiceItem[] = [];
  profileForm: SiteProfile = this.emptyProfile();
  profilePillars: DifferentiatorPillarItem[] = parseDifferentiatorsJson(null);
  testimonials: Testimonial[] = [];
  inquiries: Inquiry[] = [];
  overviewInquiries: Inquiry[] = [];
  inquiryPage = 0;
  inquiryPageSize = 20;
  inquiryTotalElements = 0;
  inquiryTotalPages = 0;
  inquirySummary: InquirySummary = {
    total: 0,
    quotes: 0,
    newCount: 0,
    readCount: 0,
    repliedCount: 0
  };
  private inquirySearchTimer: ReturnType<typeof setTimeout> | null = null;
  inquirySearchTerm = '';
  inquiryFilter = 'ALL';
  inquiryTypeFilter: 'ALL' | 'QUOTE' | 'GENERAL' = 'ALL';
  inquiryNotesDraft: Record<string, string> = {};
  selectedInquiryId = '';

testimonialForm: Testimonial = this.emptyTestimonial();

showTestimonialForm = false;
editingTestimonialId = '';
testimonialSearchTerm = '';
testimonialFilter = 'ALL';

  loading = false;
  contentLoading = false;
  busy = false;
  uploading = false;

  error = '';
  success = '';
  conflictReloadPending = false;
  fieldErrors: Record<string, string> = {};

  searchTerm = '';
  statusFilter = 'ALL';

  skillSearchTerm = '';
  serviceSearchTerm = '';

  editingId = '';
  editingSkillId = '';
  editingServiceId = '';

  selectedFile: File | null = null;
  imagePreview = '';
  technologyText = '';
  newGalleryImageUrl = '';
  newGalleryAltText = '';
  galleryUploading = false;

  showSkillForm = false;
  showServiceForm = false;

  skillBulkText = '';
  serviceBulkText = '';
  bulkImporting = false;

  form: Project = this.emptyProject();
  skillForm: Skill = this.emptySkill();
  serviceForm: ServiceItem = this.emptyService();
  serviceFeaturesText = '';
  serviceDeliverablesText = '';

  constructor(
    private http: HttpClient,
    private adminSession: AdminSessionService,
    private titleService: Title
  ) {
    this.titleService.setTitle(`${this.brand.name} | Admin CMS`);
    this.adminSession.unauthorized$.subscribe(message => {
      if (this.token) {
        this.logout(false, message);
      }
    });

    if (this.token) {
      this.loadCurrentAdmin();
      this.loadOverviewData();
    }
  }

  @HostListener('window:storage', ['$event'])
  onStorageChange(event: StorageEvent): void {
    if (event.key === ADMIN_TOKEN_KEY && !event.newValue && this.token) {
      this.logout(false, 'Signed out in another browser tab.');
    }
  }

  loadCurrentAdmin(): void {
    if (!this.token) return;

    this.http.get<AdminProfile>(
      `${API_URL}/admin/me`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: profile => {
        this.currentAdminEmail = profile.email || '';
        this.currentAdminRole = profile.role || '';
      },
      error: err => {
        if (err.status === 401) {
          this.logout();
          this.error = 'Your session expired. Please sign in again.';
        } else {
          this.error = this.errorMessage(
            err,
            'Could not verify administrator access.'
          );
        }
      }
    });
  }
loadOverviewData(): void {
  if (!this.token) return;

  this.loadProjectsOverview();
  this.loadSkills();
  this.loadServices();
  this.loadTestimonials();
  this.loadInquiriesSummary();
  this.loadOverviewInquiries();
}

  get publishedCount(): number {
    return this.overviewProjects.filter(p => p.status === 'PUBLISHED').length;
  }

  get draftCount(): number {
    return this.overviewProjects.filter(p => p.status === 'DRAFT').length;
  }

  get featuredCount(): number {
    return this.overviewProjects.filter(p => p.featured).length;
  }

  get publishedSkillsCount(): number {
  return this.skills.filter(skill => skill.published).length;
}

get publishedServicesCount(): number {
  return this.services.filter(service => service.published).length;
}

get publishedTestimonialsCount(): number {
  return this.testimonials.filter(item => item.published).length;
}


get recentInquiries(): Inquiry[] {
  return [...this.inquiries]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);
}

  get filteredProjects(): Project[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.projects.filter(project => {
      const matchesSearch =
        !term ||
        project.title.toLowerCase().includes(term) ||
        project.slug.toLowerCase().includes(term) ||
        (project.category || '').toLowerCase().includes(term);

      const matchesStatus =
        this.statusFilter === 'ALL' ||
        project.status === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  get filteredSkills(): Skill[] {
    const term = this.skillSearchTerm.trim().toLowerCase();

    return this.skills.filter(skill =>
      !term ||
      skill.name.toLowerCase().includes(term) ||
      (skill.category || '').toLowerCase().includes(term)
    );
  }

  get filteredServices(): ServiceItem[] {
    const term = this.serviceSearchTerm.trim().toLowerCase();

    return this.services.filter(service =>
      !term ||
      service.title.toLowerCase().includes(term) ||
      service.description.toLowerCase().includes(term)
    );
  }

  get newInquiriesCount(): number {
  return this.inquiries.filter(
    inquiry => inquiry.status === 'NEW'
  ).length;
}

get readInquiriesCount(): number {
  return this.inquiries.filter(
    inquiry => inquiry.status === 'READ'
  ).length;
}

get repliedInquiriesCount(): number {
  return this.inquiries.filter(
    inquiry => inquiry.status === 'REPLIED'
  ).length;
}


  private emptyProject(): Project {
    return {
      id: '',
      title: '',
      slug: '',
      shortDescription: '',
      fullDescription: '',
      category: '',
      thumbnailUrl: '',
      liveUrl: '',
      githubUrl: '',
      startDate: '',
      completionDate: '',
      clientName: '',
      roleSummary: '',
      problemStatement: '',
      solutionSummary: '',
      outcomeMetrics: '',
      featured: false,
      status: 'DRAFT',
      technologies: [],
      images: []
    };
  }

  private emptySkill(): Skill {
    return {
      id: '',
      name: '',
      category: '',
      proficiency: null,
      displayOrder: 0,
      published: false
    };
  }

  private emptyService(): ServiceItem {
    return {
      id: '',
      title: '',
      slug: '',
      shortDescription: '',
      description: '',
      targetAudience: '',
      keyFeaturesJson: '',
      deliverablesJson: '',
      startingPriceLabel: '',
      deliveryTimeline: '',
      ctaLabel: 'Explore Service',
      overviewDetails: '',
      icon: '',
      displayOrder: 0,
      published: false
    };
  }

  private authHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.token}`
    });
  }

  login(): void {
    this.error = '';
    this.busy = true;

    this.http.post<any>(`${API_URL}/auth/login`, {
      email: this.email,
      password: this.password
    }).subscribe({
      next: response => {
        if (!response?.accessToken) {
          this.error = 'Login response did not contain an access token.';
          this.busy = false;
          return;
        }

        this.token = response.accessToken;
        this.adminSession.setToken(this.token);
        this.loadCurrentAdmin();
        this.password = '';
        this.busy = false;
        this.loadOverviewData();
      },
      error: err => {
        this.error = this.errorMessage(
          err,
          'Login failed. Check your credentials.'
        );
        this.busy = false;
      }
    });
  }

  logout(revokeRemote = true, sessionMessage = ''): void {
    const tokenToRevoke = this.token;
    if (revokeRemote && tokenToRevoke) {
      this.http.post(
        `${API_URL}/auth/logout`,
        {},
        { headers: new HttpHeaders({ Authorization: `Bearer ${tokenToRevoke}` }) }
      ).subscribe({ error: () => {} });
    }

    this.token = '';
    this.currentAdminEmail = '';
    this.currentAdminRole = '';
    this.adminSession.clearToken();

    this.projects = [];
    this.skills = [];
    this.services = [];
    this.testimonials = [];
    this.inquiries = [];
    this.overviewInquiries = [];
    this.inquiryPage = 0;
    this.inquiryPageSize = 20;
    this.inquiryTotalElements = 0;
    this.inquiryTotalPages = 0;
    this.inquirySummary = {
      total: 0,
      quotes: 0,
      newCount: 0,
      readCount: 0,
      repliedCount: 0
    };
    if (this.inquirySearchTimer) {
      clearTimeout(this.inquirySearchTimer);
      this.inquirySearchTimer = null;
    }
    this.administrators = [];

    this.form = this.emptyProject();
    this.skillForm = this.emptySkill();
    this.serviceForm = this.emptyService();
    this.profileForm = this.emptyProfile();
    this.testimonialForm = this.emptyTestimonial();

    this.editingId = '';
    this.editingSkillId = '';
    this.editingServiceId = '';
    this.editingTestimonialId = '';
    this.selectedInquiryId = '';
    this.technologyText = '';
    this.selectedFile = null;
    this.imagePreview = '';

    this.searchTerm = '';
    this.statusFilter = 'ALL';
    this.skillSearchTerm = '';
    this.serviceSearchTerm = '';
    this.testimonialSearchTerm = '';
    this.testimonialFilter = 'ALL';
    this.inquirySearchTerm = '';
    this.inquiryFilter = 'ALL';
    this.inquiryTypeFilter = 'ALL';
    this.inquiryNotesDraft = {};
    this.administratorEmail = '';
    this.administratorPassword = '';

    this.view = 'overview';
    this.mobileMenu = false;
    this.showSkillForm = false;
    this.showServiceForm = false;
    this.showTestimonialForm = false;
    this.loading = false;
    this.contentLoading = false;
    this.busy = false;
    this.uploading = false;
    this.administratorLoading = false;
    this.administratorSaving = false;
    this.error = sessionMessage;
    this.success = '';
    this.conflictReloadPending = false;

    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }

  loadProjectsOverview(): void {
    if (!this.token) return;

    this.loading = true;
    this.http.get<ProjectPage>(
      `${API_URL}/admin/projects?page=0&size=100`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: response => {
        this.overviewProjects = response.content || [];
        this.overviewProjectsTotal = response.totalElements ?? this.overviewProjects.length;
        if (this.view === 'overview') {
          this.projects = this.overviewProjects;
        }
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.error = this.errorMessage(err, 'Could not load projects.');
      }
    });
  }

  loadProjects(): void {
    if (!this.token) return;

    this.loading = true;
    this.error = '';

    const statusParam =
      this.statusFilter === 'PUBLISHED' || this.statusFilter === 'DRAFT'
        ? `&status=${this.statusFilter}`
        : '';

    this.http.get<ProjectPage>(
      `${API_URL}/admin/projects?page=${this.projectPage}&size=${this.projectPageSize}${statusParam}`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: response => {
        const content = response.content || [];
        const totalPages = response.totalPages ?? 0;
        if (this.projectPage > 0 && content.length === 0 && totalPages > 0) {
          this.projectPage = Math.max(0, totalPages - 1);
          this.loadProjects();
          return;
        }
        this.projects = content;
        this.projectTotalElements = response.totalElements ?? content.length;
        this.projectTotalPages = totalPages;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.error = this.errorMessage(err, 'Could not load projects.');
      }
    });
  }

  onProjectStatusFilterChange(): void {
    this.projectPage = 0;
    this.loadProjects();
  }

  onProjectPageSizeChange(): void {
    this.projectPage = 0;
    this.loadProjects();
  }

  changeProjectPage(delta: number): void {
    const next = this.projectPage + delta;
    if (next < 0 || (this.projectTotalPages > 0 && next >= this.projectTotalPages)) {
      return;
    }
    this.projectPage = next;
    this.loadProjects();
  }

  navigate(
  view:
    | 'overview'
    | 'projects'
    | 'editor'
    | 'skills'
    | 'services'
    | 'process'
    | 'pricing'
    | 'faqs'
    | 'profile'
    | 'team'
    | 'testimonials'
    | 'experiences'
    | 'inquiries'
    | 'administrators'
): void {
    if (view === 'administrators' && this.currentAdminRole !== 'SUPER_ADMIN') {
      this.error = 'Only Super Admins can manage administrator accounts.';
      return;
    }

    this.view = view;
    this.mobileMenu = false;
    this.error = '';
    this.success = '';
    this.conflictReloadPending = false;

    if (view === 'projects') {
      this.loadProjects();
    }

    if (view === 'overview') {
      this.loadOverviewData();
    }

    if (view === 'skills') {
      this.showSkillForm = false;
      this.loadSkills();
    }

    if (view === 'services') {
      this.showServiceForm = false;
      this.loadServices();
    }
    if (view === 'profile') {
      this.loadProfile();
    }

    if (view === 'testimonials') {
      this.showTestimonialForm = false;
      this.loadTestimonials();
    }
    if (view === 'inquiries') {

      this.selectedInquiryId = '';

      this.loadInquiriesSummary();
      this.loadInquiries();

    }
    if (view === 'administrators') {
      this.loadAdministrators();
    }
  }

  // PROJECT MANAGEMENT

  openNewProject(): void {
    this.editingId = '';
    this.form = this.emptyProject();
    this.technologyText = '';
    this.selectedFile = null;
    this.imagePreview = '';
    this.newGalleryImageUrl = '';
    this.newGalleryAltText = '';
    this.fieldErrors = {};
    this.error = '';
    this.success = '';
    this.view = 'editor';
  }

  editProject(project: Project): void {
    this.editingId = project.id;
    const sortedGallery = [...(project.images || [])]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map(img => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText ?? '',
        displayOrder: img.displayOrder ?? 0
      }));
    this.form = {
      ...project,
      clientName: project.clientName ?? '',
      roleSummary: project.roleSummary ?? '',
      problemStatement: project.problemStatement ?? '',
      solutionSummary: project.solutionSummary ?? '',
      outcomeMetrics: project.outcomeMetrics ?? '',
      images: sortedGallery
    };
    this.technologyText = (project.technologies || []).join(', ');
    this.selectedFile = null;
    this.imagePreview = '';
    this.newGalleryImageUrl = '';
    this.newGalleryAltText = '';
    this.fieldErrors = {};
    this.error = '';
    this.success = '';
    this.view = 'editor';
  }

  addGalleryImageByUrl(): void {
    const url = this.newGalleryImageUrl.trim();
    if (!url) return;
    const current = this.form.images || [];
    if (current.length >= 10) {
      this.error = 'A project can include at most 10 gallery images.';
      return;
    }
    if (this.form.thumbnailUrl && url === this.form.thumbnailUrl.trim()) {
      this.error = 'This URL is already used as the main project thumbnail.';
      return;
    }
    if (current.some(img => img.imageUrl.trim() === url)) {
      this.error = 'This image URL is already in the project gallery.';
      return;
    }
    this.error = '';
    this.form.images = [
      ...current,
      {
        imageUrl: url,
        altText: this.newGalleryAltText.trim(),
        displayOrder: current.length
      }
    ];
    this.newGalleryImageUrl = '';
    this.newGalleryAltText = '';
  }

  onGalleryFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      this.error = 'Choose a PNG, JPG or WEBP image for the gallery.';
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error = 'Image size must not exceed 5 MB.';
      input.value = '';
      return;
    }
    if ((this.form.images?.length || 0) >= 10) {
      this.error = 'A project can include at most 10 gallery images.';
      input.value = '';
      return;
    }

    this.galleryUploading = true;
    this.error = '';
    const data = new FormData();
    data.append('file', file);

    this.http.post<{ url: string }>(
      `${API_URL}/admin/uploads`,
      data,
      { headers: this.authHeaders() }
    ).subscribe({
      next: res => {
        this.galleryUploading = false;
        const current = this.form.images || [];
        this.form.images = [
          ...current,
          {
            imageUrl: res.url,
            altText: this.newGalleryAltText.trim(),
            displayOrder: current.length
          }
        ];
        this.newGalleryAltText = '';
        input.value = '';
        this.success = 'Gallery image uploaded. Save the project to keep changes.';
      },
      error: err => {
        this.galleryUploading = false;
        input.value = '';
        this.error = this.errorMessage(err, 'Gallery image upload failed.');
      }
    });
  }

  moveGalleryImage(index: number, delta: number): void {
    const current = [...(this.form.images || [])];
    const target = index + delta;
    if (target < 0 || target >= current.length) return;
    const [item] = current.splice(index, 1);
    current.splice(target, 0, item);
    this.form.images = current.map((entry, idx) => ({ ...entry, displayOrder: idx }));
  }

  removeGalleryImage(index: number): void {
    const current = [...(this.form.images || [])];
    current.splice(index, 1);
    this.form.images = current.map((entry, idx) => ({ ...entry, displayOrder: idx }));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;

    this.error = '';
    this.selectedFile = null;
    this.imagePreview = '';

    if (!file) return;

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      this.error = 'Choose a PNG, JPG or WEBP image.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.error = 'Image size must not exceed 5 MB.';
      input.value = '';
      return;
    }

    this.selectedFile = file;

    const reader = new FileReader();

    reader.onload = () => {
      this.imagePreview = String(reader.result || '');
    };

    reader.readAsDataURL(file);
  }

  uploadImage(): void {
    if (!this.selectedFile) return;

    this.uploading = true;
    this.error = '';
    this.success = '';

    const data = new FormData();
    data.append('file', this.selectedFile);

    this.http.post<any>(
      `${API_URL}/admin/uploads`,
      data,
      { headers: this.authHeaders() }
    ).subscribe({
      next: response => {
        this.form.thumbnailUrl = response.url;
        this.selectedFile = null;
        this.uploading = false;
        this.success =
          'Image uploaded. Save the project to keep this image linked.';
      },
      error: err => {
        this.uploading = false;
        this.error = this.errorMessage(err, 'Image upload failed.');
      }
    });
  }

  saveProject(): void {
    this.error = '';
    this.success = '';

    if (
      !this.form.title.trim() ||
      !this.form.slug.trim() ||
      !this.form.shortDescription.trim()
    ) {
      this.error = 'Title, slug and short description are required.';
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(this.form.slug)) {
      this.error =
        'Slug must use lowercase letters, numbers and hyphens only.';
      return;
    }

    const payload: any = {
      title: this.form.title.trim(),
      slug: this.form.slug.trim(),
      shortDescription: this.form.shortDescription.trim(),
      fullDescription: this.form.fullDescription || null,
      category: this.form.category || null,
      thumbnailUrl: this.form.thumbnailUrl || null,
      liveUrl: this.form.liveUrl || null,
      githubUrl: this.form.githubUrl || null,
      startDate: this.form.startDate || null,
      completionDate: this.form.completionDate || null,
      clientName: this.form.clientName?.trim() || null,
      roleSummary: this.form.roleSummary?.trim() || null,
      problemStatement: this.form.problemStatement?.trim() || null,
      solutionSummary: this.form.solutionSummary?.trim() || null,
      outcomeMetrics: this.form.outcomeMetrics?.trim() || null,
      featured: this.form.featured,
      status: this.form.status,
      technologies: this.technologyText
        .split(',')
        .map(value => value.trim())
        .filter(Boolean),
      images: normalizeProjectGallery(this.form.images),
      version: this.editingId ? (this.form.version ?? null) : null
    };

    this.busy = true;
    this.conflictReloadPending = false;
    this.fieldErrors = {};

    const request = this.editingId
      ? this.http.put<Project>(
          `${API_URL}/admin/projects/${this.editingId}`,
          payload,
          { headers: this.authHeaders() }
        )
      : this.http.post<Project>(
          `${API_URL}/admin/projects`,
          payload,
          { headers: this.authHeaders() }
        );

    request.subscribe({
      next: () => {
        this.busy = false;
        this.conflictReloadPending = false;
        this.fieldErrors = {};

        this.success = this.editingId
          ? 'Project updated successfully.'
          : 'Project created successfully.';

        this.view = 'projects';
        this.loadProjects();
        this.loadProjectsOverview();
      },
      error: err => {
        this.busy = false;
        this.conflictReloadPending = err?.status === 409;
        this.fieldErrors = this.adminSession.extractFieldErrors(err);
        this.error = this.errorMessage(err, 'Could not save the project.');
      }
    });
  }

  toggleStatus(project: Project): void {
    const newStatus: ProjectStatus =
      project.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';

    if (
      !confirm(
        `${newStatus === 'PUBLISHED' ? 'Publish' : 'Unpublish'} "${project.title}"?`
      )
    ) {
      return;
    }

    this.conflictReloadPending = false;
    this.http.patch<Project>(
      `${API_URL}/admin/projects/${project.id}/status`,
      { status: newStatus, version: project.version ?? null },
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.success =
          `Project ${newStatus.toLowerCase()} successfully.`;
        this.loadProjects();
        this.loadProjectsOverview();
      },
      error: err => {
        this.conflictReloadPending = err?.status === 409;
        this.error = this.errorMessage(
          err,
          'Could not change project status.'
        );
      }
    });
  }

  deleteProject(project: Project): void {
    if (
      !confirm(
        `Permanently delete "${project.title}"? This cannot be undone.`
      )
    ) {
      return;
    }

    this.http.delete(
      `${API_URL}/admin/projects/${project.id}`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.success = 'Project deleted successfully.';
        this.loadProjects();
        this.loadProjectsOverview();
      },
      error: err => {
        this.error = this.errorMessage(
          err,
          'Could not delete project.'
        );
      }
    });
  }

  // SKILLS MANAGEMENT

 loadSkills(): void {
  if (!this.token) {
    this.error = 'Please sign in to access skills.';
    return;
  }

  this.contentLoading = true;
  this.error = '';

  this.http.get<any>(
    `${API_URL}/admin/skills`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      this.skills = Array.isArray(response)
        ? response
        : Array.isArray(response?.content)
          ? response.content
          : [];

      this.contentLoading = false;
    },
    error: err => {
      this.contentLoading = false;

      if (err.status === 401) {
        this.logout();
        this.error = 'Your session expired or access was denied. Please sign in again.';
      } else {
        this.error = this.errorMessage(err, 'Could not load skills.');
      }
    }
  });
}

  openNewSkill(): void {
    this.editingSkillId = '';
    this.skillForm = this.emptySkill();
    this.showSkillForm = true;
    this.error = '';
    this.success = '';
  }

  editSkill(skill: Skill): void {
    this.editingSkillId = skill.id;
    this.skillForm = { ...skill };
    this.showSkillForm = true;
    this.error = '';
    this.success = '';
  }

  cancelSkillForm(): void {
    this.showSkillForm = false;
    this.editingSkillId = '';
    this.skillForm = this.emptySkill();
  }

  saveSkill(): void {
    this.error = '';
    this.success = '';

    if (!this.skillForm.name.trim()) {
      this.error = 'Skill name is required.';
      return;
    }

    const proficiency = this.skillForm.proficiency;

    if (
      proficiency !== null &&
      (proficiency < 0 || proficiency > 100)
    ) {
      this.error = 'Proficiency must be between 0 and 100.';
      return;
    }

    const payload = {
      name: this.skillForm.name.trim(),
      category: this.skillForm.category?.trim() || null,
      proficiency,
      displayOrder: Number(this.skillForm.displayOrder) || 0,
      published: this.skillForm.published,
      version: this.editingSkillId ? (this.skillForm.version ?? null) : null
    };

    this.busy = true;
    this.conflictReloadPending = false;

    const request = this.editingSkillId
      ? this.http.put<Skill>(
          `${API_URL}/admin/skills/${this.editingSkillId}`,
          payload,
          { headers: this.authHeaders() }
        )
      : this.http.post<Skill>(
          `${API_URL}/admin/skills`,
          payload,
          { headers: this.authHeaders() }
        );

    request.subscribe({
      next: () => {
        this.busy = false;
        this.conflictReloadPending = false;

        this.success = this.editingSkillId
          ? 'Skill updated successfully.'
          : 'Skill created successfully.';

        this.cancelSkillForm();
        this.loadSkills();
      },
      error: err => {
        this.busy = false;
        this.conflictReloadPending = err?.status === 409;
        this.error = this.errorMessage(err, 'Could not save the skill.');
      }
    });
  }

  toggleSkillStatus(skill: Skill): void {
    const published = !skill.published;
    this.conflictReloadPending = false;

    const payload = {
      name: skill.name,
      category: skill.category,
      proficiency: skill.proficiency,
      displayOrder: skill.displayOrder,
      published,
      version: skill.version ?? null
    };

    this.http.put(
      `${API_URL}/admin/skills/${skill.id}`,
      payload,
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.conflictReloadPending = false;
        this.success =
          `Skill ${published ? 'published' : 'unpublished'} successfully.`;
        this.loadSkills();
      },
      error: err => {
        this.conflictReloadPending = err?.status === 409;
        this.error = this.errorMessage(
          err,
          'Could not update skill status.'
        );
      }
    });
  }


  //added

  private scrollToServiceEditor(): void {
  setTimeout(() => {
    this.serviceEditor?.nativeElement.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }, 100);
}


  deleteSkill(skill: Skill): void {
    if (!confirm(`Permanently delete skill "${skill.name}"?`)) {
      return;
    }

    this.http.delete(
      `${API_URL}/admin/skills/${skill.id}`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.success = 'Skill deleted successfully.';
        this.loadSkills();
      },
      error: err => {
        this.error = this.errorMessage(
          err,
          'Could not delete the skill.'
        );
      }
    });
  }

  // SERVICES MANAGEMENT

  loadServices(): void {
  if (!this.token) {
    this.error = 'Please sign in to access services.';
    return;
  }

  this.contentLoading = true;
  this.error = '';

  this.http.get<any>(
    `${API_URL}/admin/services`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      this.services = Array.isArray(response)
        ? response
        : Array.isArray(response?.content)
          ? response.content
          : [];

      this.contentLoading = false;
    },
    error: err => {
      this.contentLoading = false;

      if (err.status === 401) {
        this.logout();
        this.error = 'Your session expired or access was denied. Please sign in again.';
      } else {
        this.error = this.errorMessage(err, 'Could not load services.');
      }
    }
  });
}

  openNewService(): void {
  this.editingServiceId = '';
  this.serviceForm = this.emptyService();
  this.serviceFeaturesText = '';
  this.serviceDeliverablesText = '';
  this.showServiceForm = true;
  this.error = '';
  this.success = '';

  this.scrollToServiceEditor();
}

editService(service: ServiceItem): void {
  this.editingServiceId = service.id;
  this.serviceForm = { ...service };
  this.serviceFeaturesText = this.jsonArrayToLines(service.keyFeaturesJson);
  this.serviceDeliverablesText = this.jsonArrayToLines(service.deliverablesJson);
  this.showServiceForm = true;
  this.error = '';
  this.success = '';

  this.scrollToServiceEditor();
}

  cancelServiceForm(): void {
    this.showServiceForm = false;
    this.editingServiceId = '';
    this.serviceForm = this.emptyService();
    this.serviceFeaturesText = '';
    this.serviceDeliverablesText = '';
  }

  private jsonArrayToLines(raw?: string | null): string {
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.join('\n') : raw;
    } catch {
      return raw;
    }
  }

  private linesToJsonArray(lines: string): string | null {
    const items = lines.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    return items.length > 0 ? JSON.stringify(items) : null;
  }

  saveService(): void {
    this.error = '';
    this.success = '';

    if (!this.serviceForm.title.trim()) {
      this.error = 'Service title is required.';
      return;
    }

    if (!this.serviceForm.description.trim()) {
      this.error = 'Service description is required.';
      return;
    }

    const payload = {
      title: this.serviceForm.title.trim(),
      description: this.serviceForm.description.trim(),
      icon: this.serviceForm.icon?.trim() || null,
      displayOrder: Number(this.serviceForm.displayOrder) || 0,
      published: this.serviceForm.published,
      slug: this.serviceForm.slug?.trim() || null,
      shortDescription: this.serviceForm.shortDescription?.trim() || null,
      targetAudience: this.serviceForm.targetAudience?.trim() || null,
      keyFeaturesJson: this.linesToJsonArray(this.serviceFeaturesText),
      deliverablesJson: this.linesToJsonArray(this.serviceDeliverablesText),
      startingPriceLabel: this.serviceForm.startingPriceLabel?.trim() || null,
      deliveryTimeline: this.serviceForm.deliveryTimeline?.trim() || null,
      ctaLabel: this.serviceForm.ctaLabel?.trim() || null,
      overviewDetails: this.serviceForm.overviewDetails?.trim() || null,
      version: this.editingServiceId ? (this.serviceForm.version ?? null) : null
    };

    this.busy = true;
    this.conflictReloadPending = false;

    const request = this.editingServiceId
      ? this.http.put<ServiceItem>(
          `${API_URL}/admin/services/${this.editingServiceId}`,
          payload,
          { headers: this.authHeaders() }
        )
      : this.http.post<ServiceItem>(
          `${API_URL}/admin/services`,
          payload,
          { headers: this.authHeaders() }
        );

    request.subscribe({
      next: () => {
        this.busy = false;
        this.conflictReloadPending = false;

        this.success = this.editingServiceId
          ? 'Service updated successfully.'
          : 'Service created successfully.';

        this.cancelServiceForm();
        this.loadServices();
      },
      error: err => {
        this.busy = false;
        this.conflictReloadPending = err?.status === 409;
        this.error = this.errorMessage(err, 'Could not save the service.');
      }
    });
  }

  toggleServiceStatus(service: ServiceItem): void {
    const published = !service.published;
    this.conflictReloadPending = false;

    const payload = {
      title: service.title,
      description: service.description,
      icon: service.icon,
      displayOrder: service.displayOrder,
      published,
      slug: service.slug || null,
      shortDescription: service.shortDescription || null,
      targetAudience: service.targetAudience || null,
      keyFeaturesJson: service.keyFeaturesJson || null,
      deliverablesJson: service.deliverablesJson || null,
      startingPriceLabel: service.startingPriceLabel || null,
      deliveryTimeline: service.deliveryTimeline || null,
      ctaLabel: service.ctaLabel || null,
      overviewDetails: service.overviewDetails || null,
      version: service.version ?? null
    };

    this.http.put(
      `${API_URL}/admin/services/${service.id}`,
      payload,
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.conflictReloadPending = false;
        this.success =
          `Service ${published ? 'published' : 'unpublished'} successfully.`;
        this.loadServices();
      },
      error: err => {
        this.conflictReloadPending = err?.status === 409;
        this.error = this.errorMessage(
          err,
          'Could not update service status.'
        );
      }
    });
  }

  deleteService(service: ServiceItem): void {
    if (!confirm(`Permanently delete service "${service.title}"?`)) {
      return;
    }

    this.http.delete(
      `${API_URL}/admin/services/${service.id}`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.success = 'Service deleted successfully.';
        this.loadServices();
      },
      error: err => {
        this.error = this.errorMessage(
          err,
          'Could not delete the service.'
        );
      }
    });
  }

  private parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.trim().split(/\r?\n/);

  for (const line of lines) {
    if (!line.trim()) continue;

    const values: string[] = [];
    let value = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (insideQuotes && line[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        values.push(value.trim());
        value = '';
      } else {
        value += char;
      }
    }

    values.push(value.trim());
    rows.push(values);
  }

  return rows;
}

private parsePublished(value: string | undefined): boolean {
  return ['true', 'yes', '1', 'published'].includes(
    (value || '').trim().toLowerCase()
  );
}


importSkills(): void {
  this.error = '';
  this.success = '';

  const rows = this.parseCsv(this.skillBulkText);

  if (rows.length === 0) {
    this.error = 'Please enter skill data.';
    return;
  }

  // Skip an optional header row.
  const firstCell = (rows[0][0] || '').toLowerCase();

  if (firstCell === 'name') {
    rows.shift();
  }

  const records = rows.map((row, index) => ({
    name: row[0] || '',
    category: row[1] || null,
    proficiency:
      row[2] === undefined || row[2] === ''
        ? null
        : Number(row[2]),
    displayOrder:
      row[3] === undefined || row[3] === ''
        ? index + 1
        : Number(row[3]),
    published: this.parsePublished(row[4])
  }));

  if (records.length === 0 || records.some(record =>
    !record.name.trim() ||
    (record.proficiency !== null &&
      (!Number.isInteger(record.proficiency) ||
        record.proficiency < 0 ||
        record.proficiency > 100)) ||
    !Number.isInteger(record.displayOrder)
  )) {
    this.error =
      'Invalid skill data. Check names, proficiency (0–100) and display order.';
    return;
  }

  this.bulkImporting = true;

  let imported = 0;

  const saveNext = (index: number): void => {
    if (index >= records.length) {
      this.bulkImporting = false;
      this.skillBulkText = '';
      this.success = `${imported} skill(s) imported successfully.`;
      this.loadSkills();
      return;
    }

    this.http.post(
      `${API_URL}/admin/skills`,
      records[index],
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        imported++;
        saveNext(index + 1);
      },
      error: err => {
        this.bulkImporting = false;
        this.error = `${imported} skill(s) imported before an error: ${
          this.errorMessage(err, 'Import failed.')
        }`;
        this.loadSkills();
      }
    });
  };

  saveNext(0);
}


importServices(): void {
  this.error = '';
  this.success = '';

  const rows = this.parseCsv(this.serviceBulkText);

  if (rows.length === 0) {
    this.error = 'Please enter service data.';
    return;
  }

  // Skip an optional header row.
  const firstCell = (rows[0][0] || '').toLowerCase();

  if (firstCell === 'title') {
    rows.shift();
  }

  const records = rows.map((row, index) => ({
    title: row[0] || '',
    description: row[1] || '',
    icon: row[2] || null,
    displayOrder:
      row[3] === undefined || row[3] === ''
        ? index + 1
        : Number(row[3]),
    published: this.parsePublished(row[4])
  }));

  if (records.length === 0 || records.some(record =>
    !record.title.trim() ||
    !record.description.trim() ||
    !Number.isInteger(record.displayOrder)
  )) {
    this.error =
      'Invalid service data. Every service needs a title, description and valid display order.';
    return;
  }

  this.bulkImporting = true;

  let imported = 0;

  const saveNext = (index: number): void => {
    if (index >= records.length) {
      this.bulkImporting = false;
      this.serviceBulkText = '';
      this.success = `${imported} service(s) imported successfully.`;
      this.loadServices();
      return;
    }

    this.http.post(
      `${API_URL}/admin/services`,
      records[index],
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        imported++;
        saveNext(index + 1);
      },
      error: err => {
        this.bulkImporting = false;
        this.error = `${imported} service(s) imported before an error: ${
          this.errorMessage(err, 'Import failed.')
        }`;
        this.loadServices();
      }
    });
  };

  saveNext(0);
}
// PROFILE MANAGEMENT

private emptyProfile(): SiteProfile {
  return {
    name: '',
    headline: '',
    bio: '',
    email: '',
    phone: '',
    location: '',
    avatarUrl: '',
    resumeUrl: '',
    githubUrl: '',
    linkedinUrl: '',
    websiteUrl: '',
    companyTagline: '',
    companyStory: '',
    differentiatorsJson: '',
    whatsappNumber: '',
    supportEmail: '',
    businessHours: '',
    responseSla: '',
    footerTagline: '',
    logoUrl: ''
  };
}

loadProfile(): void {
  this.contentLoading = true;
  this.error = '';

  this.http.get<SiteProfile>(
    `${API_URL}/admin/profile`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      this.profileForm = {
        ...this.emptyProfile(),
        ...response,
        name: response.name ?? '',
        headline: response.headline ?? '',
        bio: response.bio ?? '',
        email: response.email ?? '',
        phone: response.phone ?? '',
        location: response.location ?? '',
        avatarUrl: response.avatarUrl ?? '',
        resumeUrl: response.resumeUrl ?? '',
        githubUrl: response.githubUrl ?? '',
        linkedinUrl: response.linkedinUrl ?? '',
        websiteUrl: response.websiteUrl ?? '',
        companyTagline: response.companyTagline ?? '',
        companyStory: response.companyStory ?? '',
        differentiatorsJson: response.differentiatorsJson ?? '',
        whatsappNumber: response.whatsappNumber ?? '',
        supportEmail: response.supportEmail ?? '',
        businessHours: response.businessHours ?? '',
        responseSla: response.responseSla ?? '',
        footerTagline: response.footerTagline ?? '',
        logoUrl: response.logoUrl ?? ''
      };

      this.profilePillars = parseDifferentiatorsJson(this.profileForm.differentiatorsJson);
      this.contentLoading = false;
    },
    error: err => {
      this.contentLoading = false;
      this.error = this.errorMessage(
        err,
        'Could not load website profile.'
      );
    }
  });
}

saveProfile(): void {
  this.busy = true;
  this.error = '';
  this.success = '';
  this.fieldErrors = {};

  const differentiatorsJson = serializeDifferentiatorsJson(this.profilePillars);
  this.profileForm.differentiatorsJson = differentiatorsJson || '';

  const payload = {
    name: this.profileForm.name.trim(),
    headline: this.profileForm.headline?.trim() || null,
    bio: this.profileForm.bio?.trim() || null,
    email: this.profileForm.email?.trim() || null,
    phone: this.profileForm.phone?.trim() || null,
    location: this.profileForm.location?.trim() || null,
    avatarUrl: this.profileForm.avatarUrl?.trim() || null,
    resumeUrl: this.profileForm.resumeUrl?.trim() || null,
    githubUrl: this.profileForm.githubUrl?.trim() || null,
    linkedinUrl: this.profileForm.linkedinUrl?.trim() || null,
    websiteUrl: this.profileForm.websiteUrl?.trim() || null,
    companyTagline: this.profileForm.companyTagline?.trim() || null,
    companyStory: this.profileForm.companyStory?.trim() || null,
    differentiatorsJson,
    whatsappNumber: this.profileForm.whatsappNumber?.trim() || null,
    supportEmail: this.profileForm.supportEmail?.trim() || null,
    businessHours: this.profileForm.businessHours?.trim() || null,
    responseSla: this.profileForm.responseSla?.trim() || null,
    footerTagline: this.profileForm.footerTagline?.trim() || null,
    logoUrl: this.profileForm.logoUrl?.trim() || null,
    version: this.profileForm.version ?? null
  };

  this.conflictReloadPending = false;
  this.http.put<SiteProfile>(
    `${API_URL}/admin/profile`,
    payload,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      this.profileForm = {
        ...this.profileForm,
        ...response
      };
      this.profilePillars = parseDifferentiatorsJson(response.differentiatorsJson);

      this.busy = false;
      this.conflictReloadPending = false;
      this.fieldErrors = {};
      this.success = 'Profile updated successfully.';
    },
    error: err => {
      this.busy = false;
      this.conflictReloadPending = err?.status === 409;
      this.fieldErrors = this.adminSession.extractFieldErrors(err);
      this.error = this.errorMessage(
        err,
        'Could not save profile.'
      );
    }
  });
}

// TESTIMONIAL MANAGEMENT

private emptyTestimonial(): Testimonial {
  return {
    name: '',
    role: '',
    company: '',
    content: '',
    avatarUrl: '',
    mediaType: 'WRITTEN',
    videoUrl: '',
    thumbnailUrl: '',
    projectTitle: '',
    displayOrder: 1,
    published: false
  };
}

get filteredTestimonials(): Testimonial[] {
  const search = this.testimonialSearchTerm.trim().toLowerCase();

  return this.testimonials.filter(item => {
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search) ||
      (item.role || '').toLowerCase().includes(search) ||
      (item.company || '').toLowerCase().includes(search) ||
      (item.projectTitle || '').toLowerCase().includes(search) ||
      (item.content || '').toLowerCase().includes(search);

    const matchesFilter =
      this.testimonialFilter === 'ALL' ||
      (this.testimonialFilter === 'PUBLISHED' && item.published) ||
      (this.testimonialFilter === 'DRAFT' && !item.published);

    return matchesSearch && matchesFilter;
  });
}

loadTestimonials(): void {
  this.contentLoading = true;
  this.error = '';

  this.http.get<Testimonial[]>(
    `${API_URL}/admin/testimonials`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      this.testimonials = response;
      this.contentLoading = false;
    },
    error: err => {
      this.contentLoading = false;
      this.error = this.errorMessage(
        err,
        'Could not load testimonials.'
      );
    }
  });
}

startTestimonialCreate(): void {
  this.editingTestimonialId = '';
  this.testimonialForm = this.emptyTestimonial();
  this.showTestimonialForm = true;
  this.error = '';
  this.success = '';
}

editTestimonial(item: Testimonial): void {
  this.editingTestimonialId = item.id || '';
  this.testimonialForm = {
    ...item,
    mediaType: item.mediaType === 'VIDEO' ? 'VIDEO' : 'WRITTEN',
    videoUrl: item.videoUrl || '',
    thumbnailUrl: item.thumbnailUrl || '',
    projectTitle: item.projectTitle || '',
    content: item.content || ''
  };
  this.showTestimonialForm = true;
  this.error = '';
  this.success = '';
}

cancelTestimonialEdit(): void {
  this.showTestimonialForm = false;
  this.editingTestimonialId = '';
  this.testimonialForm = this.emptyTestimonial();
}

saveTestimonial(): void {
  const isVideo = this.testimonialForm.mediaType === 'VIDEO';
  if (!this.testimonialForm.name.trim()) {
    this.error = 'Name is required.';
    return;
  }
  if (!isVideo && !this.testimonialForm.content.trim()) {
    this.error = 'Written testimonial content is required.';
    return;
  }
  if (isVideo && !this.testimonialForm.videoUrl?.trim()) {
    this.error = 'Video URL is required for video testimonials.';
    return;
  }

  this.busy = true;
  this.error = '';
  this.success = '';

  const payload = {
    name: this.testimonialForm.name.trim(),
    role: this.testimonialForm.role,
    company: this.testimonialForm.company,
    content: this.testimonialForm.content.trim(),
    avatarUrl: this.testimonialForm.avatarUrl,
    mediaType: isVideo ? 'VIDEO' : 'WRITTEN',
    videoUrl: isVideo ? (this.testimonialForm.videoUrl?.trim() || null) : null,
    thumbnailUrl: isVideo ? (this.testimonialForm.thumbnailUrl?.trim() || null) : null,
    projectTitle: this.testimonialForm.projectTitle?.trim() || null,
    displayOrder: Number(this.testimonialForm.displayOrder),
    published: this.testimonialForm.published,
    version: this.editingTestimonialId ? (this.testimonialForm.version ?? null) : null
  };

  this.conflictReloadPending = false;
  const request = this.editingTestimonialId
    ? this.http.put<Testimonial>(
        `${API_URL}/admin/testimonials/${this.editingTestimonialId}`,
        payload,
        { headers: this.authHeaders() }
      )
    : this.http.post<Testimonial>(
        `${API_URL}/admin/testimonials`,
        payload,
        { headers: this.authHeaders() }
      );

  request.subscribe({
    next: () => {
      this.busy = false;
      this.conflictReloadPending = false;
      this.showTestimonialForm = false;
      this.editingTestimonialId = '';
      this.testimonialForm = this.emptyTestimonial();
      this.success = 'Testimonial saved successfully.';
      this.loadTestimonials();
    },
    error: err => {
      this.busy = false;
      this.conflictReloadPending = err?.status === 409;
      this.error = this.errorMessage(
        err,
        'Could not save testimonial.'
      );
    }
  });
}

toggleTestimonialStatus(item: Testimonial): void {
  if (!item.id) return;
  this.conflictReloadPending = false;

  const payload = {
    name: item.name,
    role: item.role,
    company: item.company,
    content: item.content,
    avatarUrl: item.avatarUrl,
    mediaType: item.mediaType || 'WRITTEN',
    videoUrl: item.videoUrl || null,
    thumbnailUrl: item.thumbnailUrl || null,
    projectTitle: item.projectTitle || null,
    displayOrder: item.displayOrder,
    published: !item.published,
    version: item.version ?? null
  };

  this.http.put<Testimonial>(
    `${API_URL}/admin/testimonials/${item.id}`,
    payload,
    { headers: this.authHeaders() }
  ).subscribe({
    next: () => {
      this.conflictReloadPending = false;
      this.success = `Testimonial ${payload.published ? 'published' : 'unpublished'} successfully.`;
      this.loadTestimonials();
    },
    error: err => {
      this.conflictReloadPending = err?.status === 409;
      this.error = this.errorMessage(
        err,
        'Could not update testimonial status.'
      );
    }
  });
}

deleteTestimonial(item: Testimonial): void {
  if (!item.id) return;

  if (!confirm(`Delete testimonial from ${item.name}?`)) {
    return;
  }

  this.http.delete(
    `${API_URL}/admin/testimonials/${item.id}`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: () => {
      this.success = 'Testimonial deleted successfully.';
      this.loadTestimonials();
    },
    error: err => {
      this.error = this.errorMessage(
        err,
        'Could not delete testimonial.'
      );
    }
  });
}

// INQUIRY MANAGEMENT

get quoteInquiriesCount(): number {
  return this.inquiries.filter(item => item.inquiryType === 'QUOTE').length;
}

get filteredInquiries(): Inquiry[] {
  const term = this.inquirySearchTerm.trim().toLowerCase();

  return this.inquiries.filter(item => {
    const matchesSearch =
      !term ||
      item.name.toLowerCase().includes(term) ||
      item.email.toLowerCase().includes(term) ||
      (item.subject || '').toLowerCase().includes(term) ||
      (item.companyName || '').toLowerCase().includes(term) ||
      (item.selectedPackage || '').toLowerCase().includes(term) ||
      item.message.toLowerCase().includes(term);

    const matchesStatus =
      this.inquiryFilter === 'ALL' ||
      item.status === this.inquiryFilter;

    const normalizedType = item.inquiryType === 'QUOTE' ? 'QUOTE' : 'GENERAL';
    const matchesType =
      this.inquiryTypeFilter === 'ALL' ||
      normalizedType === this.inquiryTypeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });
}

loadInquiriesSummary(): void {
  if (!this.token) return;

  this.http.get<InquirySummary>(
    `${API_URL}/admin/inquiries/summary`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: summary => {
      if (summary) {
        this.inquirySummary = {
          total: summary.total ?? 0,
          quotes: summary.quotes ?? 0,
          newCount: summary.newCount ?? 0,
          readCount: summary.readCount ?? 0,
          repliedCount: summary.repliedCount ?? 0
        };
      }
    },
    error: err => {
      if (err.status === 401) {
        this.logout();
        this.error = 'Your session expired. Please sign in again.';
      }
    }
  });
}

loadOverviewInquiries(): void {
  if (!this.token) return;

  this.http.get<InquiryPage | Inquiry[]>(
    `${API_URL}/admin/inquiries?page=0&size=5`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      const items = Array.isArray(response)
        ? response
        : response?.content || [];
      this.overviewInquiries = items.slice(0, 5);
    },
    error: err => {
      if (err.status === 401) {
        this.logout();
        this.error = 'Your session expired. Please sign in again.';
      }
    }
  });
}

onInquirySearchChange(): void {
  if (this.inquirySearchTimer) {
    clearTimeout(this.inquirySearchTimer);
  }
  this.inquirySearchTimer = setTimeout(() => {
    this.inquiryPage = 0;
    this.loadInquiries();
  }, 250);
}

onInquiryFilterChange(): void {
  this.inquiryPage = 0;
  this.loadInquiries();
}

onInquiryPageSizeChange(): void {
  this.inquiryPage = 0;
  this.loadInquiries();
}

changeInquiryPage(delta: number): void {
  const next = this.inquiryPage + delta;
  if (next < 0 || (this.inquiryTotalPages > 0 && next >= this.inquiryTotalPages)) {
    return;
  }
  this.inquiryPage = next;
  this.loadInquiries();
}

loadInquiries(): void {
  this.contentLoading = true;
  this.error = '';

  const params = new URLSearchParams();
  params.set('page', String(this.inquiryPage));
  params.set('size', String(this.inquiryPageSize));
  if (this.inquiryFilter !== 'ALL') {
    params.set('status', this.inquiryFilter);
  }
  if (this.inquiryTypeFilter !== 'ALL') {
    params.set('inquiryType', this.inquiryTypeFilter);
  }
  const term = this.inquirySearchTerm.trim();
  if (term) {
    params.set('search', term);
  }

  this.http.get<InquiryPage | Inquiry[]>(
    `${API_URL}/admin/inquiries?${params.toString()}`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: response => {
      const content = Array.isArray(response)
        ? response
        : response?.content || [];
      const totalPages = Array.isArray(response)
        ? (content.length > 0 ? 1 : 0)
        : (response?.totalPages ?? 0);
      const totalElements = Array.isArray(response)
        ? content.length
        : (response?.totalElements ?? content.length);

      if (this.inquiryPage > 0 && content.length === 0 && totalPages > 0) {
        this.inquiryPage = Math.max(0, totalPages - 1);
        this.loadInquiries();
        return;
      }

      this.inquiries = content;
      this.inquiryTotalPages = totalPages;
      this.inquiryTotalElements = totalElements;

      const drafts: Record<string, string> = {};
      for (const item of this.inquiries) {
        drafts[item.id] = item.internalNotes || '';
      }
      this.inquiryNotesDraft = drafts;
      this.contentLoading = false;
    },
    error: err => {
      this.contentLoading = false;

      if (err.status === 401) {
        this.logout();
        this.error = 'Your session expired. Please sign in again.';
      } else {
        this.error = this.errorMessage(
          err,
          'Could not load inquiries.'
        );
      }
    }
  });
}

updateInquiryStatus(
  inquiry: Inquiry,
  status: 'NEW' | 'READ' | 'REPLIED'
): void {
  this.error = '';
  this.success = '';
  this.conflictReloadPending = false;

  this.http.patch(
    `${API_URL}/admin/inquiries/${inquiry.id}/status`,
    { status, version: inquiry.version ?? null },
    { headers: this.authHeaders() }
  ).subscribe({
    next: () => {
      this.success = `Inquiry marked as ${status.toLowerCase()}.`;
      this.loadInquiriesSummary();
      this.loadInquiries();
    },
    error: err => {
      this.conflictReloadPending = err?.status === 409;
      this.error = this.errorMessage(
        err,
        'Could not update inquiry status.'
      );
    }
  });
}

saveInquiryNotes(inquiry: Inquiry): void {
  this.error = '';
  this.success = '';
  this.conflictReloadPending = false;
  this.busy = true;

  this.http.patch<Inquiry>(
    `${API_URL}/admin/inquiries/${inquiry.id}/notes`,
    {
      internalNotes: this.inquiryNotesDraft[inquiry.id] || '',
      version: inquiry.version ?? null
    },
    { headers: this.authHeaders() }
  ).subscribe({
    next: updated => {
      this.busy = false;
      this.success = 'Internal notes saved.';
      this.inquiries = this.inquiries.map(item => item.id === updated.id ? updated : item);
      this.inquiryNotesDraft[updated.id] = updated.internalNotes || '';
    },
    error: err => {
      this.busy = false;
      this.conflictReloadPending = err?.status === 409;
      this.error = this.errorMessage(
        err,
        'Could not save internal notes.'
      );
    }
  });
}

isSafeUrl(url?: string | null): boolean {
  return isSafeAdminUrl(url, false);
}

deleteInquiry(inquiry: Inquiry): void {
  if (!confirm(`Permanently delete the inquiry from ${inquiry.name}?`)) {
    return;
  }

  this.http.delete(
    `${API_URL}/admin/inquiries/${inquiry.id}`,
    { headers: this.authHeaders() }
  ).subscribe({
    next: () => {
      this.success = 'Inquiry deleted successfully.';

      if (this.selectedInquiryId === inquiry.id) {
        this.selectedInquiryId = '';
      }

      this.loadInquiriesSummary();
      this.loadInquiries();
    },
    error: err => {
      this.error = this.errorMessage(
        err,
        'Could not delete inquiry.'
      );
    }
  });
}

  // ADMINISTRATOR MANAGEMENT

  loadAdministrators(): void {
    if (this.currentAdminRole !== 'SUPER_ADMIN') {
      return;
    }

    this.administratorLoading = true;

    this.http.get<Administrator[]>(
      `${API_URL}/admin/administrators`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: response => {
        this.administrators = response || [];
        this.administratorLoading = false;
      },
      error: err => {
        this.administratorLoading = false;

        if (err.status === 401) {
          this.logout();
          this.error = 'Your session expired. Please sign in again.';
        } else {
          this.error = this.errorMessage(
            err,
            'Could not load administrator accounts.'
          );
        }
      }
    });
  }

  createAdministrator(): void {
    this.error = '';
    this.success = '';
    this.fieldErrors = {};

    const email = this.administratorEmail.trim().toLowerCase();
    const password = this.administratorPassword;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.fieldErrors['email'] = 'Enter a valid email address.';
      this.error = this.fieldErrors['email'];
      return;
    }

    if (password.length < 12 || password.length > 64 || utf8ByteLength(password) > 72) {
      this.fieldErrors['password'] = 'Password must be 12-64 characters and at most 72 UTF-8 bytes.';
      this.error = this.fieldErrors['password'];
      return;
    }

    this.administratorSaving = true;

    this.http.post<Administrator>(
      `${API_URL}/admin/administrators`,
      { email, password },
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.administratorEmail = '';
        this.administratorPassword = '';
        this.administratorSaving = false;
        this.fieldErrors = {};
        this.success = 'Administrator account created successfully.';
        this.loadAdministrators();
      },
      error: err => {
        this.administratorSaving = false;
        this.fieldErrors = this.adminSession.extractFieldErrors(err);
        this.error = this.errorMessage(
          err,
          'Could not create the administrator account.'
        );
      }
    });
  }

  toggleAdministratorStatus(admin: Administrator): void {
    this.error = '';
    this.success = '';

    const isCurrentAdmin =
      admin.email.toLowerCase() === this.currentAdminEmail.toLowerCase();

    if (admin.enabled && isCurrentAdmin) {
      this.error = 'You cannot disable your own account.';
      return;
    }

    const nextStatus = !admin.enabled;
    const action = nextStatus ? 'enable' : 'disable';

    if (!confirm(`Are you sure you want to ${action} ${admin.email}?`)) {
      return;
    }

    this.http.patch<Administrator>(
      `${API_URL}/admin/administrators/${admin.id}/status`,
      { enabled: nextStatus },
      { headers: this.authHeaders() }
    ).subscribe({
      next: () => {
        this.success = `Administrator account ${nextStatus ? 'enabled' : 'disabled'} successfully.`;
        this.loadAdministrators();
      },
      error: err => {
        this.error = this.errorMessage(
          err,
          'Could not update administrator status.'
        );
      }
    });
  }

  // SHARED UTILITIES

  assetUrl(url?: string | null): string {
    return resolveAdminAssetUrl(url, API_ORIGIN);
  }

  reloadConflictedView(): void {
    this.conflictReloadPending = false;
    this.error = '';
    this.success = '';

    if (this.view === 'editor' && this.editingId) {
      this.http.get<Project>(
        `${API_URL}/admin/projects/${this.editingId}`,
        { headers: this.authHeaders() }
      ).subscribe({
        next: fresh => {
          this.editProject(fresh);
          this.success = 'Reloaded latest project version.';
        },
        error: err => {
          this.error = this.errorMessage(err, 'Could not reload the latest project.');
        }
      });
      return;
    }

    if (this.view === 'profile') {
      this.loadProfile();
      return;
    }

    if (this.view === 'projects') {
      this.loadProjects();
      return;
    }

    if (this.view === 'skills') {
      const targetId = this.showSkillForm ? this.editingSkillId : '';
      this.http.get<Skill[]>(
        `${API_URL}/admin/skills`,
        { headers: this.authHeaders() }
      ).subscribe({
        next: freshList => {
          this.skills = freshList || [];
          const latest = targetId ? this.skills.find(s => s.id === targetId) : undefined;
          if (latest) {
            this.editSkill(latest);
            this.success = 'Reloaded latest skill version.';
          } else {
            this.cancelSkillForm();
            this.success = 'Reloaded latest skills list.';
          }
        },
        error: err => {
          this.error = this.errorMessage(err, 'Could not reload latest skills.');
        }
      });
      return;
    }

    if (this.view === 'services') {
      const targetId = this.showServiceForm ? this.editingServiceId : '';
      this.http.get<ServiceItem[]>(
        `${API_URL}/admin/services`,
        { headers: this.authHeaders() }
      ).subscribe({
        next: freshList => {
          this.services = freshList || [];
          const latest = targetId ? this.services.find(s => s.id === targetId) : undefined;
          if (latest) {
            this.editService(latest);
            this.success = 'Reloaded latest service version.';
          } else {
            this.cancelServiceForm();
            this.success = 'Reloaded latest services list.';
          }
        },
        error: err => {
          this.error = this.errorMessage(err, 'Could not reload latest services.');
        }
      });
      return;
    }

    if (this.view === 'testimonials') {
      const targetId = this.showTestimonialForm ? this.editingTestimonialId : '';
      this.http.get<Testimonial[]>(
        `${API_URL}/admin/testimonials`,
        { headers: this.authHeaders() }
      ).subscribe({
        next: freshList => {
          this.testimonials = freshList || [];
          const latest = targetId ? this.testimonials.find(t => t.id === targetId) : undefined;
          if (latest) {
            this.editTestimonial(latest);
            this.success = 'Reloaded latest testimonial version.';
          } else {
            this.cancelTestimonialEdit();
            this.success = 'Reloaded latest testimonials list.';
          }
        },
        error: err => {
          this.error = this.errorMessage(err, 'Could not reload latest testimonials.');
        }
      });
      return;
    }

    if (this.view === 'inquiries') {
      this.loadInquiriesSummary();
      this.loadInquiries();
    }
  }

  private errorMessage(err: unknown, fallback: string): string {
    return this.adminSession.extractErrorMessage(err, fallback);
  }
}
