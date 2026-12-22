import { useColorScheme } from 'react-native';

const light = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  sunken: '#E9EDF2',
  border: '#DFE4EB',
  text: '#1D293D',
  muted: '#5B6779',
  primary: '#2453E0',
  onPrimary: '#FFFFFF',
  premium: '#7C3AED',
  premiumSoft: '#F1EBFE',
  good: '#047857',
  goodSoft: '#DDF5EA',
  bad: '#C81E3A',
  badSoft: '#FDE7EA',
  warn: '#9A5B00',
  warnSoft: '#FDF0D3',
};

const dark: typeof light = {
  background: '#0C121C',
  surface: '#161F2D',
  sunken: '#222D3E',
  border: '#28344A',
  text: '#EEF2F7',
  muted: '#9AA7BA',
  primary: '#3D6BF2',
  onPrimary: '#FFFFFF',
  premium: '#B79BFF',
  premiumSoft: '#2A2147',
  good: '#4ADE9E',
  goodSoft: '#11382C',
  bad: '#FF8A98',
  badSoft: '#45202A',
  warn: '#F9C35A',
  warnSoft: '#3D3015',
};

export type Theme = typeof light;

export const useIsDark = () => useColorScheme() === 'dark';
export const useTheme = () => (useIsDark() ? dark : light);

/** The rear number plate. It looks the same in both themes, as on the road. */
export const PLATE = { background: '#FFD21F', text: '#14181F', band: '#0B3FA8' };

/** Behind the hero image on the search screen, in both themes. */
export const HERO = '#1D293D';

export const FONT = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
};
