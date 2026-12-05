import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Administrator } from '../admin.models';

@Component({
  selector: 'app-administrators-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="administrator-page">
      <div class="administrator-intro">
        <div>
          <h2>Administrator management</h2>
          <p>Control who can access the {{ brandName }} administration workspace.</p>
        </div>
        <span class="administrator-role-note">SUPER ADMIN ACCESS</span>
      </div>

      <div class="administrator-layout">
        <form class="administrator-create-card" (ngSubmit)="createSubmit.emit()">
          <div class="administrator-card-heading">
            <h3>Create administrator</h3>
            <p>New accounts receive standard Admin permissions.</p>
          </div>

          <label for="administratorEmail">Email address</label>
          <input
            id="administratorEmail"
            type="email"
            name="administratorEmail"
            [ngModel]="administratorEmail"
            (ngModelChange)="administratorEmailChange.emit($event)"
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
            [ngModel]="administratorPassword"
            (ngModelChange)="administratorPasswordChange.emit($event)"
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
              (click)="refreshClick.emit()"
              [disabled]="administratorLoading"
            >
              {{ administratorLoading ? 'Loading...' : 'Refresh' }}
            </button>
          </div>

          @if (administratorLoading) {
            <div class="administrator-empty">Loading administrator accounts...</div>
          } @else if (administrators.length === 0) {
            <div class="administrator-empty">No administrator accounts found.</div>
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
                        @if (admin.email.toLowerCase() === currentAdminEmail.toLowerCase()) {
                          <small class="administrator-you-label">Current account</small>
                        }
                      </td>
                      <td>
                        <span class="administrator-role">{{ admin.role }}</span>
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
                            admin.email.toLowerCase() === currentAdminEmail.toLowerCase()
                          "
                          (click)="toggleStatus.emit(admin)"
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
  `
})
export class AdministratorsPanelComponent {
  @Input() brandName = 'VELANTURE';
  @Input() administrators: Administrator[] = [];
  @Input() currentAdminEmail = '';
  @Input() administratorEmail = '';
  @Input() administratorPassword = '';
  @Input() administratorLoading = false;
  @Input() administratorSaving = false;
  @Input() fieldErrors: Record<string, string> = {};

  @Output() administratorEmailChange = new EventEmitter<string>();
  @Output() administratorPasswordChange = new EventEmitter<string>();
  @Output() createSubmit = new EventEmitter<void>();
  @Output() refreshClick = new EventEmitter<void>();
  @Output() toggleStatus = new EventEmitter<Administrator>();
}
