import { requireNativeModule } from 'expo-modules-core';

// Raise these if a dot or haraka is not readable on a real page, and report the new size.
const maxSide = 2000;
const quality = 75;

export type Page = { fileName: string; uri: string; bytes: number; width: number; height: number };
export type ScannerStatus = 'ready' | 'not-downloaded' | 'no-play-services';
type ScanResult = { status: 'cancelled' } | { status: 'saved'; pages: Page[] };

type PageScanner = {
	status(): Promise<ScannerStatus>;
	scan(maxSide: number, quality: number): Promise<ScanResult>;
};

const scanner = () => requireNativeModule<PageScanner>('PageScanner');

export const scannerStatus = async () => scanner().status();
export const scanPages = async () => scanner().scan(maxSide, quality);
