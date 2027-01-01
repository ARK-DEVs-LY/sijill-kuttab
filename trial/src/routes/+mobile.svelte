<script lang="ts">
	import { List, Screen, Text, View, insets, useRouter } from 'expo-svelte';
	import Button from '#lib/Button.svelte';
	import { ltr, strings } from '#lib/strings.ts';
	import { students } from '#lib/students.ts';
	import { theme } from '#lib/theme.ts';

	const router = useRouter();
	const rowHeight = 76;
</script>

<Screen title={strings.home}>
	<View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
		<Button label={strings.counters} onPress={() => router.goto('/counters')} />
		<Button label={strings.scan} onPress={() => router.goto('/scan')} />
		<Button label={strings.database} onPress={() => router.goto('/database')} />
	</View>
	<List items={students} {rowHeight} keyOf={(student) => student.number} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: insets.bottom }}>
		{#snippet row(student)}
			<View
				style={{
					height: rowHeight,
					justifyContent: 'center',
					gap: 4,
					paddingHorizontal: 16,
					borderBottomWidth: 1,
					borderBottomColor: theme.colors.background,
					backgroundColor: theme.colors.surface
				}}
			>
				<Text style={{ color: theme.colors.text, fontSize: 19, fontWeight: '600' }}>{student.name}</Text>
				<Text style={{ color: theme.colors.secondaryText, fontSize: 15 }}>
					{strings.number}: {ltr(student.number)} · {strings.phone}: {ltr(student.phone)} · {strings.date}: {ltr(student.date)}
				</Text>
			</View>
		{/snippet}
	</List>
</Screen>
