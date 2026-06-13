import { Component, Input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'hd-loading-state',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: '<mat-spinner diameter="32" />'
})
export class LoadingStateComponent {}

@Component({
  selector: 'hd-empty-state',
  standalone: true,
  template: '<p class="empty">{{ message }}</p>',
  styles: ['.empty { color: #5f6b7a; margin: 1rem 0; }']
})
export class EmptyStateComponent {
  @Input() message = 'No records found.';
}
