import { deleteDatabaseAsync, deserializeDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { createQueue, mistakeTypes, noMistakes, type Counts, type MistakeType } from './taps.ts';

const write = createQueue();
let opened: Promise<SQLiteDatabase> | undefined;

function database() {
	opened ??= open().catch((error) => {
		opened = undefined;
		throw error;
	});
	return opened;
}

async function open() {
	const db = await openDatabaseAsync('trial.db');
	await db.execAsync(`
		PRAGMA journal_mode = WAL;
		PRAGMA synchronous = FULL;
		PRAGMA foreign_keys = ON;
		CREATE TABLE IF NOT EXISTS mistake (
			type TEXT PRIMARY KEY,
			count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0)
		) STRICT;
	`);
	for (const type of mistakeTypes) await db.runAsync('INSERT OR IGNORE INTO mistake (type) VALUES (?)', type);
	return db;
}

/** Waits for the writes already queued, so it never returns an older count. */
export const readCounts = (): Promise<Counts> =>
	write(async () => {
		const db = await database();
		const counts = noMistakes();
		for (const row of await db.getAllAsync<{ type: MistakeType; count: number }>('SELECT type, count FROM mistake')) {
			counts[row.type] = row.count;
		}
		return counts;
	});

/** One commit per tap. Returns the milliseconds the write itself took. */
export const changeCount = (type: MistakeType, by: 1 | -1): Promise<number> =>
	write(async () => {
		const db = await database();
		const start = performance.now();
		const { changes } = await db.runAsync('UPDATE mistake SET count = count + ? WHERE type = ?', by, type);
		if (changes !== 1) throw new Error('The tap was not written');
		return performance.now() - start;
	});

export const resetCounts = (): Promise<void> =>
	write(async () => {
		await (await database()).runAsync('UPDATE mistake SET count = 0');
	});

export type Check = { name: string; passed: boolean; detail: string };

/** What milestone 1 relies on, proved on the device itself. */
export async function checkDatabase(): Promise<Check[]> {
	const name = 'check.db';
	await deleteDatabaseAsync(name).catch(() => {}); // not there on the first run
	const db = await openDatabaseAsync(name);
	const checks: Check[] = [];
	const check = async (label: string, run: () => Promise<[boolean, string]>) => {
		try {
			const [passed, detail] = await run();
			checks.push({ name: label, passed, detail });
		} catch (error) {
			checks.push({ name: label, passed: false, detail: String(error) });
		}
	};
	const children = async () => (await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM child'))?.n ?? -1;
	const fill = () => db.execAsync(`DELETE FROM child; DELETE FROM parent; INSERT INTO parent VALUES ('a'); INSERT INTO child VALUES ('a');`);

	try {
		await db.execAsync(`
			PRAGMA foreign_keys = ON;
			CREATE TABLE parent (id TEXT PRIMARY KEY) STRICT;
			CREATE TABLE child (parent_id TEXT NOT NULL REFERENCES parent(id) ON DELETE CASCADE) STRICT;
			CREATE TABLE number (n INTEGER NOT NULL) STRICT;
		`);
		await check('SQLite', async () => {
			const row = await db.getFirstAsync<{ v: string }>('SELECT sqlite_version() AS v');
			return [row !== null, row?.v ?? ''];
		});
		await check('STRICT', async () => {
			const refused = await db.runAsync(`INSERT INTO number VALUES ('x')`).then(() => false, () => true);
			return [refused, 'text refused in an INTEGER column'];
		});
		await check('CASCADE', async () => {
			await fill();
			await db.runAsync('DELETE FROM parent');
			const left = await children();
			return [left === 0, `children left: ${left}`];
		});
		await check('CASCADE, withTransactionAsync', async () => {
			await fill();
			await db.withTransactionAsync(async () => void (await db.runAsync('DELETE FROM parent')));
			const left = await children();
			return [left === 0, `children left: ${left}`];
		});
		// Expected: the pragma is ignored inside a transaction, and the library has already run BEGIN.
		await check('withExclusiveTransactionAsync cannot enforce foreign keys', async () => {
			let on = -1;
			await db.withExclusiveTransactionAsync(async (transaction) => {
				await transaction.execAsync('PRAGMA foreign_keys = ON');
				on = (await transaction.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys'))?.foreign_keys ?? -1;
			});
			return [on === 0, `foreign_keys: ${on}`];
		});
		await check('serialize, deserialize, integrity_check', async () => {
			await fill();
			const copy = await deserializeDatabaseAsync(await db.serializeAsync());
			try {
				const row = await copy.getFirstAsync<{ integrity_check: string }>('PRAGMA integrity_check');
				const kept = await copy.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM child');
				return [row?.integrity_check === 'ok' && kept?.n === 1, `${row?.integrity_check}, rows: ${kept?.n}`];
			} finally {
				await copy.closeAsync();
			}
		});
	} finally {
		await db.closeAsync();
	}
	return checks;
}
