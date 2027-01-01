#!/usr/bin/env bash
# Checks a built release APK against the privacy rules of docs/spec.md. Usage: check-apk.sh <apk> <build-tools directory>
set -euo pipefail
apk=$1
aapt2=$2/aapt2

permissions=$("$aapt2" dump permissions "$apk")
echo "$permissions"
if grep -E "name='android\.permission\.(INTERNET|CAMERA|RECORD_AUDIO|POST_NOTIFICATIONS|SYSTEM_ALERT_WINDOW|ACCESS_(FINE|COARSE|BACKGROUND|MEDIA)_LOCATION|(READ|WRITE)_(CONTACTS|EXTERNAL_STORAGE)|READ_MEDIA_[A-Z_]+|GET_ACCOUNTS)'" <<<"$permissions"; then
	echo "Forbidden permission in the release APK" >&2
	exit 1
fi

manifest=$("$aapt2" dump xmltree --file AndroidManifest.xml "$apk")
if ! grep -qE 'allowBackup\(0x[0-9a-f]+\)=false' <<<"$manifest"; then
	echo "android:allowBackup is not false" >&2
	exit 1
fi
if grep -E 'debuggable\(0x[0-9a-f]+\)=true' <<<"$manifest"; then
	echo "The release APK is debuggable" >&2
	exit 1
fi
echo "APK size: $(stat -c %s "$apk") bytes"
