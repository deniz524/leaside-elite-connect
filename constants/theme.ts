export const COLORS = {
  navy: '#091628',
  navyCard: '#122034',
  navyMid: '#0d1b2e',
  navyDeep: '#060f1c',
  white: '#FFFFFF',
  gold: '#D4A853',
  goldLight: '#E8C97A',
  goldDark: '#B8922E',
  textMuted: 'rgba(255,255,255,0.60)',
  textDim: 'rgba(255,255,255,0.35)',
  border: 'rgba(212,168,83,0.25)',
  cardBorder: 'rgba(255,255,255,0.07)',
  overlay: 'rgba(9,22,40,0.88)',
  success: '#4CAF50',
  danger: '#E53E3E',
  practice: '#3A7BD5',
  game: '#D4A853',
  maybe: '#8B7355',
} as const;

// Light-theme palette for the web/desktop portal.
// Cream-on-navy editorial aesthetic — warmer than typical SaaS greys.
export const LIGHT = {
  // Canvas
  cream:        '#F4EFE3',  // primary content background — warm cream
  creamSoft:    '#FAF6EC',  // alt surface (hover, banded rows)
  paper:        '#FFFFFF',  // raised card surface
  paperWarm:    '#FBFAF6',  // very subtle warm white

  // Ink (text on cream)
  ink:          '#0D1B2E',  // primary text (deep navy)
  inkSoft:      '#374458',
  inkMuted:     '#6B7588',
  inkDim:       '#9AA1B0',

  // Hairlines & dividers (warm beige, not grey)
  hairline:     '#E3DAC3',
  hairlineSoft: '#EDE5D2',

  // Sidebar
  sidebar:      '#0B1A2D',  // slightly richer than navyDeep
  sidebarTop:   '#091628',
  sidebarLine:  'rgba(212,168,83,0.14)',
  sidebarText:  'rgba(255,255,255,0.62)',
  sidebarHover: 'rgba(212,168,83,0.06)',
  sidebarActive:'rgba(212,168,83,0.12)',

  // Brand accent (consistent with existing gold)
  gold:         '#D4A853',
  goldDeep:     '#B0883A',

  // Stat icon wells (soft tinted backgrounds + saturated icon)
  blueBg:       '#E2ECFB',
  blueFg:       '#2C6BD8',
  emeraldBg:    '#DCF1E5',
  emeraldFg:    '#1A8D5F',
  goldBg:       '#F6E7C3',
  goldFg:       '#B0883A',
  coralBg:      '#FBE2DC',
  coralFg:      '#C7553A',
  plumBg:       '#EBE0F0',
  plumFg:       '#7B4A99',

  // Status pills
  pillGoBg:     '#D7EFDF',
  pillGoText:   '#1A6B45',
  pillWarnBg:   '#FCEACB',
  pillWarnText: '#8A5A12',
  pillSkipBg:   '#F2E3DF',
  pillSkipText: '#9A3A24',
  pillInfoBg:   '#DEE9FC',
  pillInfoText: '#1F4FA8',
  pillNeutralBg:'#ECE7DA',
  pillNeutralText:'#5D5847',
} as const;

export const TIERS = [
  { name: 'Bronze',   minPoints: 0,   maxPoints: 99,       color: '#CD7F32', next: 'Silver'   },
  { name: 'Silver',   minPoints: 100, maxPoints: 199,      color: '#A8B4C0', next: 'Gold'     },
  { name: 'Gold',     minPoints: 200, maxPoints: 299,      color: '#FFD700', next: 'Platinum' },
  { name: 'Platinum', minPoints: 300, maxPoints: 399,      color: '#E8E8F0', next: 'Elite'    },
  { name: 'Elite',    minPoints: 400, maxPoints: Infinity, color: '#D4A853', next: null        },
] as const;

export const FONTS = {
  display: 'BebasNeue_400Regular',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
} as const;

// Web-only typography: refined sans-serif throughout (no condensed display).
// Mobile keeps Bebas Neue for brand consistency; web uses DM Sans everywhere.
export const WEB_FONTS = {
  heading: 'DMSans_700Bold',
  subheading: 'DMSans_500Medium',
  body: 'DMSans_400Regular',
  bold: 'DMSans_700Bold',
} as const;

export const Colors = {
  light: { text: '#11181C', background: '#fff', tint: '#D4A853', icon: '#687076', tabIconDefault: '#687076', tabIconSelected: '#D4A853' },
  dark:  { text: '#ECEDEE', background: '#091628', tint: '#D4A853', icon: '#9BA1A6', tabIconDefault: '#9BA1A6', tabIconSelected: '#D4A853' },
};
