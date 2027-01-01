import { createContext, useContext } from 'react';

export const DARK = { bg: '#2a0a14', text: '#ffeeec', muted: '#e6bcc1', card: '#4a1825', bar: '#1d060d', active: '#ff7a6e' };
export const LIGHT = { bg: '#ffe3df', text: '#2a0a14', muted: '#6b3540', card: '#ffffff', bar: '#ffffff', active: '#b3202f' };
export const HOT = '#ff5a4f';
export const INK = '#2a0a14';
export const DEEP = '#1d060d';
export const SOFT = '#f8d9d6';

export const FONT = { regular: 'Onest_400Regular', bold: 'Onest_600SemiBold', heavy: 'Onest_700Bold', display: 'Unbounded_700Bold' };

export const ThemeContext = createContext(DARK);
export const useTheme = () => useContext(ThemeContext);
