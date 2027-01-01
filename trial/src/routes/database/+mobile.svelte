<script lang="ts">
	import { onMount } from 'svelte';
	import { Screen, ScrollView, Text, View } from 'expo-svelte';
	import { checkDatabase, type Check } from '#lib/storage.ts';
	import { ltr, strings } from '#lib/strings.ts';
	import { theme } from '#lib/theme.ts';

	let checks = $state<Check[]>([]);
	let message = $state(strings.loading);

	onMount(async () => {
		try {
			checks = await checkDatabase();
			message = '';
		} catch {
			message = strings.loadFailed;
		}
	});
</script>

<Screen title={strings.database}>
	<ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 16 }}>
		{#if message}<Text style={{ color: theme.colors.text, fontSize: 17 }}>{message}</Text>{/if}
		{#each checks as check (check.name)}
			<View style={{ gap: 4 }}>
				<Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: '600' }}>{check.passed ? strings.passed : strings.failed}: {ltr(check.name)}</Text>
				<Text style={{ color: theme.colors.secondaryText, fontSize: 15 }}>{ltr(check.detail)}</Text>
			</View>
		{/each}
	</ScrollView>
</Screen>
