// Payless orange color palette
export const colors = {
  background: '#0D0D0D',
  surface: '#1A1A1A',
  surfaceLight: '#252525',
  primary: '#fbaf03',
  primaryDark: '#e09902',
  secondary: '#ff8c42',
  accent: '#ffd23f',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  textMuted: '#6B6B6B',
  border: '#2A2A2A',
  gradient1: ['#fbaf03', '#ff8c42'] as const,
  gradient2: ['#ff8c42', '#ffd23f'] as const,
  gradient3: ['#fbaf03', '#ffd23f'] as const,
  glow: 'rgba(251, 175, 3, 0.3)',
};

export const shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.37,
    shadowRadius: 7.49,
    elevation: 8,
  },
};
