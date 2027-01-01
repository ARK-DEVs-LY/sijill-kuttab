<script lang="ts">
	import { Pressable, Text } from 'expo-svelte';
	import { theme } from './theme.ts';

	let { label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean } = $props();
</script>

<Pressable
	{onPress}
	{disabled}
	accessibilityRole="button"
	accessibilityState={{ disabled }}
	style={{
		flex: 1,
		minHeight: 56,
		paddingHorizontal: 8,
		borderRadius: 12,
		alignItems: 'center',
		justifyContent: 'center',
		opacity: disabled ? 0.4 : 1,
		backgroundColor: theme.colors.accent
	}}
>
	<Text style={{ color: theme.colors.onAccent, fontSize: 17, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
</Pressable>
