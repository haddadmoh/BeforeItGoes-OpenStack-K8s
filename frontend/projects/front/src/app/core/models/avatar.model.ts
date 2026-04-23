export const AVATAR_TYPES = ['apple', 'broccoli', 'carrot', 'banana', 'bread'] as const;
export const AVATAR_EYE_STYLES = ['happy', 'angry', 'sleepy', 'cool'] as const;
export const AVATAR_MOUTH_STYLES = ['smile', 'neutral', 'surprise'] as const;
export const AVATAR_ACCESSORIES = ['glasses', 'hat', 'leaf', 'crown', 'none'] as const;
export const AVATAR_BACKGROUNDS = ['circle'] as const;
export const AVATAR_ANIMATIONS = ['none', 'bounce', 'dance', 'blink'] as const;

export type AvatarType = (typeof AVATAR_TYPES)[number];
export type AvatarEyeStyle = (typeof AVATAR_EYE_STYLES)[number];
export type AvatarMouthStyle = (typeof AVATAR_MOUTH_STYLES)[number];
export type AvatarAccessory = (typeof AVATAR_ACCESSORIES)[number];
export type AvatarBackground = (typeof AVATAR_BACKGROUNDS)[number];
export type AvatarAnimation = (typeof AVATAR_ANIMATIONS)[number];

export interface AvatarConfig {
  type: AvatarType;
  color: string;
  eyes: AvatarEyeStyle;
  mouth: AvatarMouthStyle;
  accessory: AvatarAccessory;
  background: AvatarBackground;
  animation: AvatarAnimation;
}

export interface AvatarOption<T extends string> {
  label: string;
  value: T;
  description: string;
}

export interface AvatarColorOption {
  label: string;
  value: string;
  className: string;
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  type: 'apple',
  color: '#4CAF50',
  eyes: 'happy',
  mouth: 'smile',
  accessory: 'glasses',
  background: 'circle',
  animation: 'bounce',
};

export const AVATAR_TYPE_OPTIONS: ReadonlyArray<AvatarOption<AvatarType>> = [
  { label: 'Apple', value: 'apple', description: 'Classic round fruit with a playful stem.' },
  { label: 'Broccoli', value: 'broccoli', description: 'Fluffy green crown with a veggie silhouette.' },
  { label: 'Carrot', value: 'carrot', description: 'Tall root mascot with a lively tapered shape.' },
  { label: 'Banana', value: 'banana', description: 'Curved cheerful fruit with a relaxed posture.' },
  { label: 'Bread', value: 'bread', description: 'Cozy loaf-inspired mascot with soft edges.' },
];

export const AVATAR_COLOR_OPTIONS: ReadonlyArray<AvatarColorOption> = [
  { label: 'Fresh Green', value: '#4CAF50', className: 'avatar-color-option--fresh-green' },
  { label: 'Mint', value: '#2FBF9B', className: 'avatar-color-option--mint' },
  { label: 'Lemon', value: '#F2C94C', className: 'avatar-color-option--lemon' },
  { label: 'Coral', value: '#FF7A59', className: 'avatar-color-option--coral' },
  { label: 'Berry', value: '#E9487A', className: 'avatar-color-option--berry' },
  { label: 'Sky', value: '#5BA7FF', className: 'avatar-color-option--sky' },
];

export const AVATAR_EYE_OPTIONS: ReadonlyArray<AvatarOption<AvatarEyeStyle>> = [
  { label: 'Happy', value: 'happy', description: 'Bright curved eyes with a friendly mood.' },
  { label: 'Angry', value: 'angry', description: 'Sharper brows for a determined expression.' },
  { label: 'Sleepy', value: 'sleepy', description: 'Relaxed eyes with a calmer vibe.' },
  { label: 'Cool', value: 'cool', description: 'Sunglasses-style eyes with extra attitude.' },
];

export const AVATAR_MOUTH_OPTIONS: ReadonlyArray<AvatarOption<AvatarMouthStyle>> = [
  { label: 'Smile', value: 'smile', description: 'Warm and upbeat.' },
  { label: 'Neutral', value: 'neutral', description: 'Balanced and understated.' },
  { label: 'Surprise', value: 'surprise', description: 'Wide-eyed and curious.' },
];

export const AVATAR_ACCESSORY_OPTIONS: ReadonlyArray<AvatarOption<AvatarAccessory>> = [
  { label: 'Glasses', value: 'glasses', description: 'Rounded frames for a smart look.' },
  { label: 'Hat', value: 'hat', description: 'A simple cap to top things off.' },
  { label: 'Leaf', value: 'leaf', description: 'Nature-inspired accent detail.' },
  { label: 'Crown', value: 'crown', description: 'A playful mascot royalty touch.' },
  { label: 'None', value: 'none', description: 'Keep it clean and minimal.' },
];

export const AVATAR_ANIMATION_OPTIONS: ReadonlyArray<AvatarOption<AvatarAnimation>> = [
  { label: 'None', value: 'none', description: 'Static preview without motion.' },
  { label: 'Bounce', value: 'bounce', description: 'Soft vertical bounce for a cheerful feel.' },
  { label: 'Dance', value: 'dance', description: 'Gentle side-to-side groove.' },
  { label: 'Blink', value: 'blink', description: 'Subtle face animation for extra life.' },
];

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;

function isOptionValue<T extends readonly string[]>(value: unknown, options: T): value is T[number] {
  return typeof value === 'string' && options.includes(value as T[number]);
}

export function isValidAvatarColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

export function normalizeAvatarConfig(value: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  return {
    type: isOptionValue(value?.type, AVATAR_TYPES) ? value.type : DEFAULT_AVATAR_CONFIG.type,
    color: isValidAvatarColor(value?.color) ? value.color.toUpperCase() : DEFAULT_AVATAR_CONFIG.color,
    eyes: isOptionValue(value?.eyes, AVATAR_EYE_STYLES) ? value.eyes : DEFAULT_AVATAR_CONFIG.eyes,
    mouth: isOptionValue(value?.mouth, AVATAR_MOUTH_STYLES) ? value.mouth : DEFAULT_AVATAR_CONFIG.mouth,
    accessory: isOptionValue(value?.accessory, AVATAR_ACCESSORIES) ? value.accessory : DEFAULT_AVATAR_CONFIG.accessory,
    background: isOptionValue(value?.background, AVATAR_BACKGROUNDS) ? value.background : DEFAULT_AVATAR_CONFIG.background,
    animation: isOptionValue(value?.animation, AVATAR_ANIMATIONS) ? value.animation : DEFAULT_AVATAR_CONFIG.animation,
  };
}
