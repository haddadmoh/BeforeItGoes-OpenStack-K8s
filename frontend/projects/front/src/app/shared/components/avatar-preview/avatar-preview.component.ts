import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

import { AvatarConfig } from '../../../core/models/avatar.model';
import { AvatarDisplayComponent } from '../avatar-display/avatar-display.component';

@Component({
  selector: 'app-avatar-preview',
  imports: [CommonModule, AvatarDisplayComponent],
  templateUrl: './avatar-preview.component.html',
  styleUrl: './avatar-preview.component.scss',
})
export class AvatarPreviewComponent {
  @Input({ required: true }) avatar!: AvatarConfig;
  @Input() title = 'Live avatar preview';
  @Input() subtitle = 'Every step updates your mascot instantly.';
}
