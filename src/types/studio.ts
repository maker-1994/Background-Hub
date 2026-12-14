export type MenuKey =
  | 'dashboard'
  | 'stage'
  | 'designer'
  | 'templates'
  | 'animations'
  | 'ornaments'
  | 'music'
  | 'video'
  | 'materials'
  | 'rundown'
  | 'media'
  | 'files'
  | 'settings';

export type AspectRatioPreset = '16:9' | '9:16' | '4:3' | 'custom';

export type DesignCategoryGroup = 'Acara Formal' | 'Acara Nonformal' | 'Desain Khusus';

export type AnimationType =
  | 'none'
  | 'floating-particles'
  | 'falling-stars'
  | 'sparkling-lights'
  | 'moving-gradient'
  | 'animated-waves'
  | 'rotating-shapes'
  | 'flying-confetti'
  | 'fireworks'
  | 'light-rays'
  | 'neon-glow'
  | 'moving-lines'
  | 'snowfall'
  | 'falling-petals'
  | 'floating-bubbles'
  | 'smoke'
  | 'equalizer'
  | 'animated-pattern'
  | 'aurora-curtains'
  | 'bokeh-lights'
  | 'starfield-warp'
  | 'laser-beams'
  | 'matrix-rain'
  | 'cyber-grid'
  | 'fireflies'
  | 'golden-dust'
  | 'prism-shards'
  | 'ribbon-trails'
  | 'nebula-clouds'
  | 'rain-streaks'
  | 'floating-lanterns'
  | 'confetti-cannon'
  | 'shockwave-pulse';

export type AnimationDirection = 'up' | 'down' | 'left' | 'right' | 'radial';

export interface AnimationConfig {
  enabled: boolean;
  type: AnimationType;
  speed: number; // 0.2 to 3.0
  intensity: number; // 0.1 to 1.0
  direction: AnimationDirection;
  objectSize: number; // 0.5 to 2.5
  particleCount: number; // 10 to 200
  opacity: number; // 0.1 to 1.0
  duration: number; // seconds for loop/export
  loop: boolean;
  playing: boolean;
  accentColor: string;
}

export interface BackgroundConfig {
  type: 'solid' | 'gradient' | 'image';
  solidColor: string;
  gradientType: 'linear' | 'radial';
  gradientAngle: number;
  gradientStops: [string, string, string?];
  imageUrl?: string;
  imageLocalId?: string;
  imageOpacity: number;
  overlayColor: string;
  overlayOpacity: number;
}

export type CanvasElementType = 'text' | 'image' | 'shape' | 'line' | 'ornament';

export type ShapeVariant = 'rectangle' | 'circle' | 'triangle' | 'diamond' | 'hexagon' | 'star' | 'frame';
export type LineVariant = 'solid' | 'dashed' | 'double' | 'gradient' | 'brackets';

export type TextVisualEffect =
  | 'none'
  | 'neon-glow'
  | 'gradient-gold'
  | 'gradient-sunset'
  | 'gradient-cyber'
  | 'gradient-royal'
  | 'outline'
  | 'shadow-3d'
  | 'glass-badge'
  | 'solid-badge'
  | 'metallic'
  | 'retro-split'
  | 'soft-bloom';

export type TextAnimationType =
  | 'none'
  | 'fade-up'
  | 'fade-down'
  | 'zoom-in'
  | 'float'
  | 'pulse-glow'
  | 'shimmer'
  | 'wave-drift'
  | 'typewriter'
  | 'glitch'
  | 'bounce-soft'
  | 'tracking-expand'
  | 'slide-left'
  | 'slide-right'
  | 'swing-tilt';

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  zIndex: number;
  locked?: boolean;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number; // px relative to 1920px reference width
  fontWeight?: '400' | '500' | '600' | '700' | '800';
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  textTransform?: 'none' | 'uppercase' | 'capitalize';
  textShadow?: boolean;
  textEffect?: TextVisualEffect;
  textEffectColor?: string;
  textEffectIntensity?: number; // 0.3 to 2.0
  textAnimation?: TextAnimationType;
  textAnimationSpeed?: number; // 0.4 to 2.5
  textAnimationDelay?: number; // 0 to 5 sec
  textAnimationLoop?: boolean;
  // Image / Logo props
  src?: string;
  localId?: string;
  objectFit?: 'contain' | 'cover';
  borderRadius?: number;
  // Shape props
  shapeVariant?: ShapeVariant;
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  // Line props
  lineVariant?: LineVariant;
  // Ornament props
  ornamentId?: string;
  accentColor?: string;
}

export interface DesignProject {
  id: string;
  name: string;
  category: DesignCategoryGroup;
  subCategory: string;
  aspectRatio: AspectRatioPreset;
  width: number;
  height: number;
  background: BackgroundConfig;
  elements: CanvasElement[];
  animation: AnimationConfig;
  createdAt: string;
  updatedAt: string;
}

export type MediaCategory =
  | 'Background'
  | 'Gambar'
  | 'Ornamen'
  | 'Animasi'
  | 'Musik'
  | 'Video'
  | 'Logo'
  | 'Dokumen'
  | 'File lainnya';

export type StudioFolderKey =
  | 'BACKGROUNDS'
  | 'TEMPLATES'
  | 'IMAGES'
  | 'ORNAMENTS'
  | 'ANIMATIONS'
  | 'MUSIC'
  | 'VIDEOS'
  | 'LOGOS'
  | 'PROJECTS';

export interface MediaItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  category: MediaCategory;
  folderKey: StudioFolderKey;
  customFolderName?: string;
  localBlobId?: string;
  thumbnailDataUrl?: string;
  duration?: number;
  isBuiltIn?: boolean;
}

export type MusicCategory =
  | 'Musik pembukaan acara'
  | 'Musik penyambutan tamu'
  | 'Musik formal'
  | 'Musik instrumental'
  | 'Musik santai'
  | 'Musik motivasi'
  | 'Musik hiburan'
  | 'Musik penutup acara'
  | 'Playlist custom';

export interface AudioTrack {
  id: string;
  title: string;
  fileName: string;
  category: MusicCategory;
  duration: number;
  mediaId?: string;
  localBlobId?: string;
  builtInPreset?: 'opening' | 'formal' | 'ambient';
}

export interface MusicPlaylist {
  id: string;
  name: string;
  category: MusicCategory;
  trackIds: string[];
  updatedAt: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export interface VideoItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  duration: number;
  size: number;
  mediaId?: string;
  localBlobId?: string;
  thumbnailDataUrl?: string;
  order: number;
}

export interface YouTubeItem {
  id: string;
  videoId: string;
  url: string;
  title: string;
  thumbnail: string;
  category: string;
  order: number;
}

export type MaterialKind =
  | 'pdf'
  | 'word'
  | 'excel'
  | 'powerpoint'
  | 'text'
  | 'image'
  | 'link'
  | 'other';

export interface MaterialItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  kind: MaterialKind;
  size: number;
  uploadedAt: string;
  mediaId?: string;
  localBlobId?: string;
  externalUrl?: string;
  embedUrl?: string;
  notes?: string;
  order: number;
}

export type PresentationStageMode = 'design' | 'video' | 'youtube' | 'material';

export interface StudioSettings {
  theme?: 'light' | 'dark';
  defaultAspectRatio: AspectRatioPreset;
  autoSave: boolean;
  presenterAutoHideControls: boolean;
  presenterHideDelaySec: number;
  autoPauseMusicOnVideo?: boolean;
}

export interface RundownCue {
  id: string;
  title: string;
  startTime: string; // e.g. "08:00"
  durationMin: number;
  speaker?: string;
  notes?: string;
  stageMode: PresentationStageMode;
  projectId?: string;
  videoId?: string;
  youtubeId?: string;
  materialId?: string;
  trackId?: string;
  tickerText?: string;
  completed?: boolean;
}

export type LowerThirdTheme = 'indigo' | 'gold' | 'emerald' | 'slate';

export interface LowerThirdConfig {
  visible: boolean;
  title: string;
  subtitle: string;
  theme: LowerThirdTheme;
  position: 'left' | 'center';
}

export interface LowerThirdPreset {
  id: string;
  title: string;
  subtitle: string;
  theme: LowerThirdTheme;
}

export interface StageOverlayState {
  showClock: boolean;
  showTimer: boolean;
  timerMode: 'corner' | 'center';
  timerLabel: string;
  timerDurationSec: number;
  timerRemainingSec: number;
  timerRunning: boolean;
  showTicker: boolean;
  tickerText: string;
  tickerSpeedSec: number;
  screenBlank: 'none' | 'black' | 'white';
  lowerThird: LowerThirdConfig;
}

export interface CustomFolder {
  id: string;
  name: string;
  parentKey: StudioFolderKey;
  createdAt: string;
}
