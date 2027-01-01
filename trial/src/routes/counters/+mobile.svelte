<script lang="ts">
	import { onMount } from 'svelte';
	import { Pressable, Screen, Text, TextInput, View, insets, windowSize } from 'expo-svelte';
	import { Share } from 'expo-svelte/platform';
	import Button from '#lib/Button.svelte';
	import { changeCount, readCounts, resetCounts } from '#lib/storage.ts';
	import { strings } from '#lib/strings.ts';
	import { mistakeTypes, noMistakes, total, type Counts, type MistakeType } from '#lib/taps.ts';
	import { theme } from '#lib/theme.ts';

	let counts = $state<Counts>(noMistakes());
	let saved = $state(0);
	let slowest = $state(0);
	let ready = $state(false);
	let problem = $state('');
	let passage = $state('');
	let history = $state<MistakeType[]>([]);

	const landscape = $derived(windowSize.width > windowSize.height);

	onMount(load);

	async function load() {
		try {
			counts = await readCounts();
			saved = total(counts);
			ready = true;
		} catch {
			ready = false;
			problem = strings.loadFailed;
		}
	}

	// The screen changes at once. The write joins the queue behind earlier taps.
	async function change(type: MistakeType, by: 1 | -1) {
		counts[type] += by;
		try {
			slowest = Math.max(slowest, await changeCount(type, by));
			saved += by;
		} catch {
			ready = false; // no new taps until the saved counts are back on the screen
			problem = strings.writeFailed;
			history = [];
			await load();
		}
	}

	function tap(type: MistakeType) {
		if (!ready) return;
		history.push(type);
		void change(type, 1);
	}

	function undo() {
		const type = history.pop();
		if (type) void change(type, -1);
	}

	async function reset() {
		ready = false;
		history = [];
		slowest = 0;
		problem = '';
		await resetCounts().catch(() => (problem = strings.writeFailed));
		await load();
	}

	function share() {
		const lines = mistakeTypes.map((type) => `${strings.mistakes[type]}: ${counts[type]}`);
		if (passage.trim()) lines.unshift(`${strings.passage}: ${passage.trim()}`);
		void Share.share({ message: lines.join('\n') });
	}
</script>

<Screen title={strings.counters}>
	<View style={{ flex: 1, gap: 8, padding: 12, paddingBottom: 12 + insets.bottom }}>
		<TextInput
			bind:value={passage}
			placeholder={strings.passageHint}
			placeholderTextColor={theme.colors.secondaryText}
			accessibilityLabel={strings.passage}
			style={{
				minHeight: 48,
				paddingHorizontal: 12,
				borderRadius: 12,
				fontSize: 17,
				color: theme.colors.text,
				backgroundColor: theme.colors.surface
			}}
		/>
		<Text style={{ color: theme.colors.text, fontSize: 15 }}>
			{#if problem}{problem}{:else if !ready}{strings.loading}{:else}{strings.onScreen}: {total(counts)} · {strings.saved}: {saved} · {strings.slowestWrite}: {Math.ceil(slowest)}{/if}
		</Text>
		<View style={{ flex: 1, gap: 8, flexDirection: landscape ? 'row' : 'column' }}>
			{#each mistakeTypes as type (type)}
				<!-- Counted when the finger lands, so a tap that slides off the button is not lost. -->
				<Pressable
					onPressIn={() => tap(type)}
					disabled={!ready}
					accessibilityRole="button"
					accessibilityLabel={`${strings.mistakes[type]} ${counts[type]}`}
					style={{
						flex: 1,
						minHeight: 64,
						paddingHorizontal: 16,
						borderRadius: 16,
						alignItems: 'center',
						justifyContent: landscape ? 'center' : 'space-between',
						flexDirection: landscape ? 'column' : 'row',
						backgroundColor: theme.colors.surface
					}}
				>
					<Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: '600', textAlign: 'center' }}>{strings.mistakes[type]}</Text>
					<Text style={{ color: theme.colors.accent, fontSize: 34, fontWeight: '700' }}>{counts[type]}</Text>
				</Pressable>
			{/each}
		</View>
		<View style={{ flexDirection: 'row', gap: 8 }}>
			<Button label={strings.undo} onPress={undo} disabled={!ready || history.length === 0} />
			<Button label={strings.share} onPress={share} disabled={!ready} />
			<Button label={strings.reset} onPress={reset} disabled={!ready} />
		</View>
	</View>
</Screen>
