<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Stack } from 'expo-svelte';
	import { theme } from '#lib/theme.ts';

	let { children }: { children: Snippet } = $props();
</script>

<!--
	The app shell: children is the root navigator, a native stack of the screens under src/routes. The options of <Stack> are the
	defaults of every screen: an opaque background in the system's light or dark mode, so a pushed screen covers the one below it,
	and a status bar that follows the mode.
-->
<Stack statusBar={{ style: 'auto' }} style={{ backgroundColor: theme.colors.background }}>
	{@render children()}
</Stack>
