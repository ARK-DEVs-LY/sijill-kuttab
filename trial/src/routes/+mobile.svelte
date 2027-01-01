<script lang="ts">
	import { Pressable, Screen, Text, View, useRouter } from 'expo-svelte';
	import { theme } from '#lib/theme.ts';

	const router = useRouter();
	let taps = $state(0);
</script>

<Screen title="تجربة الكُتّاب" header={{ large: true }}>
	<View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center' }}>
		<Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: '700' }}>Expo Svelte</Text>
		<Text style={{ color: theme.colors.secondaryText, fontSize: 16 }}>Tapped {taps} {taps === 1 ? 'time' : 'times'}.</Text>
		<Pressable onPress={() => taps++} accessibilityRole="button" style={{ padding: 14, borderRadius: 12, backgroundColor: theme.colors.accent }}>
			<Text style={{ color: theme.colors.onAccent, fontSize: 16, fontWeight: '600' }}>Tap</Text>
		</Pressable>
		<Pressable onPress={() => router.goto('/details')} accessibilityRole="button" style={{ padding: 14, borderRadius: 12, backgroundColor: theme.colors.surface }}>
			<Text style={{ color: theme.colors.accent, fontSize: 16, fontWeight: '600' }}>Open details</Text>
		</Pressable>
	</View>
</Screen>
