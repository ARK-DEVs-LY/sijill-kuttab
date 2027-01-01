export const mistakeTypes = ['lahn_jali', 'lahn_khafi', 'fath', 'waqf', 'ada'] as const;
export type MistakeType = (typeof mistakeTypes)[number];
export type Counts = Record<MistakeType, number>;

export const noMistakes = (): Counts => ({ lahn_jali: 0, lahn_khafi: 0, fath: 0, waqf: 0, ada: 0 });
export const total = (counts: Counts) => mistakeTypes.reduce((sum, type) => sum + counts[type], 0);

/** Runs tasks one at a time, in the order they were added. A failed task does not stop the next one. */
export function createQueue() {
	let last: Promise<unknown> = Promise.resolve();
	return <T>(task: () => Promise<T>): Promise<T> => {
		const result = last.then(task);
		last = result.catch(() => {});
		return result;
	};
}
