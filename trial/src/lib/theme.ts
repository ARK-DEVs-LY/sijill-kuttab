import { colorScheme } from 'expo-svelte';

// The colours of the native screens, in the system's light and dark mode. A template that reads `theme.colors` draws again when the
// user switches, because `colorScheme.current` is reactive.
const light = {
	background: '#f2f2f7',
	surface: '#ffffff',
	text: '#000000',
	secondaryText: '#6c6c70',
	accent: '#007aff',
	onAccent: '#ffffff'
};
const dark: typeof light = {
	background: '#000000',
	surface: '#1c1c1e',
	text: '#ffffff',
	secondaryText: '#98989f',
	accent: '#0a84ff',
	onAccent: '#ffffff'
};

export const theme = {
	get colors() {
		return colorScheme.current === 'dark' ? dark : light;
	}
};
