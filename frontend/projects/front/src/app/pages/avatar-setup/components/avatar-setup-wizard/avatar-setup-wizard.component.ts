import { CommonModule, NgComponentOutlet } from '@angular/common';
import { Component, DestroyRef, Type, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AvatarConfig, DEFAULT_AVATAR_CONFIG, normalizeAvatarConfig } from '../../../../core/models/avatar.model';
import { AvatarService } from '../../../../core/services/avatar.service';
import { AuthService } from '../../../../core/services/auth.service';
import { AvatarPreviewComponent } from '../../../../shared/components/avatar-preview/avatar-preview.component';
import { AvatarStepAccessoriesComponent } from '../avatar-step-accessories/avatar-step-accessories.component';
import { AvatarStepAnimationComponent } from '../avatar-step-animation/avatar-step-animation.component';
import { AvatarStepColorComponent } from '../avatar-step-color/avatar-step-color.component';
import { AvatarStepEyesComponent } from '../avatar-step-eyes/avatar-step-eyes.component';
import { AvatarStepMouthComponent } from '../avatar-step-mouth/avatar-step-mouth.component';
import { AvatarStepTypeComponent } from '../avatar-step-type/avatar-step-type.component';

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;

type StepField = keyof AvatarConfig;

interface WizardStep {
  label: string;
  title: string;
  description: string;
  component: Type<unknown> | null;
  fields: StepField[];
}

@Component({
  selector: 'app-avatar-setup-wizard',
  imports: [CommonModule, ReactiveFormsModule, NgComponentOutlet, AvatarPreviewComponent],
  templateUrl: './avatar-setup-wizard.component.html',
  styleUrl: './avatar-setup-wizard.component.scss',
})
export class AvatarSetupWizardComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly avatarService = inject(AvatarService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly steps: ReadonlyArray<WizardStep> = [
    {
      label: 'Type',
      title: 'Pick the mascot base',
      description: 'Start with the fruit or food shape that best fits your personality.',
      component: AvatarStepTypeComponent,
      fields: ['type'],
    },
    {
      label: 'Color',
      title: 'Choose a signature color',
      description: 'Use one of the curated palette colors or enter your own custom hex value.',
      component: AvatarStepColorComponent,
      fields: ['color'],
    },
    {
      label: 'Eyes',
      title: 'Set the expression',
      description: 'Give the mascot a mood that feels energetic, calm, bold, or cool.',
      component: AvatarStepEyesComponent,
      fields: ['eyes'],
    },
    {
      label: 'Mouth',
      title: 'Shape the face',
      description: 'Fine-tune the expression with a smile, neutral line, or surprised mouth.',
      component: AvatarStepMouthComponent,
      fields: ['mouth'],
    },
    {
      label: 'Accessories',
      title: 'Add a finishing detail',
      description: 'Top off the mascot with a crown, hat, leaf, glasses, or keep it simple.',
      component: AvatarStepAccessoriesComponent,
      fields: ['accessory'],
    },
    {
      label: 'Animation',
      title: 'Bring it to life',
      description: 'Preview how the avatar feels in motion before you lock it in.',
      component: AvatarStepAnimationComponent,
      fields: ['animation'],
    },
    {
      label: 'Review',
      title: 'Review your mascot',
      description: 'Confirm the choices, then save the avatar back to your profile.',
      component: null,
      fields: ['type', 'color', 'eyes', 'mouth', 'accessory', 'animation'],
    },
  ];

  readonly avatarForm = this.formBuilder.nonNullable.group({
    type: [DEFAULT_AVATAR_CONFIG.type, Validators.required],
    color: [DEFAULT_AVATAR_CONFIG.color, [Validators.required, Validators.pattern(HEX_COLOR_PATTERN)]],
    eyes: [DEFAULT_AVATAR_CONFIG.eyes, Validators.required],
    mouth: [DEFAULT_AVATAR_CONFIG.mouth, Validators.required],
    accessory: [DEFAULT_AVATAR_CONFIG.accessory, Validators.required],
    background: [DEFAULT_AVATAR_CONFIG.background, Validators.required],
    animation: [DEFAULT_AVATAR_CONFIG.animation, Validators.required],
  });

  readonly currentStepIndex = signal(0);
  readonly previewAvatar = this.avatarService.wizardAvatar;
  readonly totalSteps = this.steps.length;
  readonly workflowLabels = this.steps.map((step) => step.label);
  readonly currentStep = computed(() => this.steps[this.currentStepIndex()]);
  readonly currentStepNumber = computed(() => this.currentStepIndex() + 1);
  readonly progressWidth = computed(() => `${(this.currentStepNumber() / this.totalSteps) * 100}%`);
  readonly currentStepComponent = computed(() => this.currentStep().component);
  readonly currentStepInputs = computed(() => ({ form: this.avatarForm }));
  readonly isFirstStep = computed(() => this.currentStepIndex() === 0);
  readonly isReviewStep = computed(() => this.currentStepIndex() === this.totalSteps - 1);

  constructor() {
    const initialAvatar = this.avatarService.beginWizard();
    this.avatarForm.reset(initialAvatar, { emitEvent: false });

    this.avatarForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.avatarService.updateWizard(value);
    });
  }

  get userName(): string {
    return this.authService.currentUserName() || 'your profile';
  }

  nextStep(): void {
    if (!this.isCurrentStepValid()) {
      this.markCurrentStepTouched();
      return;
    }

    this.currentStepIndex.update((index) => Math.min(index + 1, this.totalSteps - 1));
  }

  previousStep(): void {
    this.currentStepIndex.update((index) => Math.max(index - 1, 0));
  }

  cancel(): void {
    this.avatarService.discardWizard();
    void this.router.navigate(['/profile']);
  }

  saveAvatar(): void {
    if (this.avatarForm.invalid) {
      this.avatarForm.markAllAsTouched();
      return;
    }

    this.avatarService.commitWizard();
    void this.router.navigate(['/profile']);
  }

  formatLabel(value: string): string {
    return value
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  displayAvatar(): AvatarConfig {
    return normalizeAvatarConfig(this.previewAvatar());
  }

  private isCurrentStepValid(): boolean {
    return this.currentStep().fields.every((field) => this.avatarForm.controls[field].valid);
  }

  private markCurrentStepTouched(): void {
    for (const field of this.currentStep().fields) {
      this.avatarForm.controls[field].markAsTouched();
    }
  }
}
