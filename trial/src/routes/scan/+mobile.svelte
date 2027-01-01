<script lang="ts">
	import { onMount } from 'svelte';
	import { Image, Screen, ScrollView, Text, View, insets, windowSize } from 'expo-svelte';
	import Button from '#lib/Button.svelte';
	import { scanPages, scannerStatus, type Page } from '#lib/scanner.ts';
	import { ltr, strings } from '#lib/strings.ts';
	import { theme } from '#lib/theme.ts';

	let pages = $state<Page[]>([]);
	let message = $state('');
	let busy = $state(false);
	let zoom = $state(1);

	const width = $derived((windowSize.width - 24) * zoom);

	// The code and the original text are for the trial report only.
	function explain(error: unknown) {
		const { code = '', message: detail = '' } = error as { code?: string; message?: string };
		return `${strings.scannerError[code] ?? strings.scannerFailed}\n${ltr(`${code} ${detail}`)}`;
	}

	onMount(async () => {
		try {
			message = strings.scannerStatus[await scannerStatus()];
		} catch (error) {
			message = explain(error);
		}
	});

	async function scan() {
		busy = true;
		message = strings.scanning;
		try {
			const result = await scanPages();
			if (result.status === 'saved') pages = [...result.pages, ...pages];
			message = result.status === 'saved' ? '' : strings.cancelled;
		} catch (error) {
			message = explain(error);
		} finally {
			busy = false;
		}
	}
</script>

<Screen title={strings.scan}>
	<View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
		<Button label={strings.startScan} onPress={scan} disabled={busy} />
		<Button label={`${strings.zoom} ×${zoom}`} onPress={() => (zoom = zoom === 4 ? 1 : zoom * 2)} disabled={pages.length === 0} />
	</View>
	{#if message}
		<Text style={{ color: theme.colors.text, fontSize: 17, paddingHorizontal: 16, paddingBottom: 12 }}>{message}</Text>
	{/if}
	<ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, gap: 16, paddingBottom: 12 + insets.bottom }}>
		{#each pages as page (page.fileName)}
			<Text style={{ color: theme.colors.secondaryText, fontSize: 15 }}>
				{strings.size}: {Math.ceil(page.bytes / 1024)} {strings.kilobytes} · {ltr(`${page.width} × ${page.height}`)}
			</Text>
			<ScrollView horizontal>
				<Image source={{ uri: page.uri }} resizeMode="contain" accessibilityLabel={strings.scan} style={{ width, height: (width * page.height) / page.width }} />
			</ScrollView>
		{/each}
	</ScrollView>
</Screen>
