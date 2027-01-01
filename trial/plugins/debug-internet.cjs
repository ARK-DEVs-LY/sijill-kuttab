// Release builds block INTERNET in app.json. A debug build still has to reach the dev server.
const { withDangerousMod } = require('expo/config-plugins');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const permission = '<uses-permission android:name="android.permission.INTERNET"/>';

module.exports = (config) =>
	withDangerousMod(config, [
		'android',
		(config) => {
			for (const variant of ['debug', 'debugOptimized']) {
				const file = join(config.modRequest.platformProjectRoot, 'app/src', variant, 'AndroidManifest.xml');
				const manifest = readFileSync(file, 'utf8');
				if (manifest.includes(permission)) continue;
				if (!manifest.includes('<application')) throw new Error(`Unexpected manifest: ${file}`);
				writeFileSync(file, manifest.replace('<application', `${permission}\n\n    <application`));
			}
			return config;
		}
	]);
