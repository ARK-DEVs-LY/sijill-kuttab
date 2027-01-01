import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQueue, mistakeTypes, noMistakes, total } from '../src/lib/taps.ts';

test('every fast tap is written, in order, while earlier writes are still running', async () => {
	const add = createQueue();
	const written: number[] = [];
	let running = 0;
	await Promise.all(
		Array.from({ length: 200 }, (_, tap) =>
			add(async () => {
				assert.equal(++running, 1);
				await new Promise((done) => setTimeout(done, tap % 3));
				written.push(tap);
				running--;
			})
		)
	);
	assert.deepEqual(written, Array.from({ length: 200 }, (_, tap) => tap));
});

test('a failed write is reported and does not block the next one', async () => {
	const add = createQueue();
	const failed = add(() => Promise.reject(new Error('disk full')));
	const next = add(async () => 'written');
	await assert.rejects(failed, /disk full/);
	assert.equal(await next, 'written');
});

test('the total covers the five types', () => {
	const counts = noMistakes();
	for (const type of mistakeTypes) counts[type] = 2;
	assert.equal(total(counts), 10);
});
