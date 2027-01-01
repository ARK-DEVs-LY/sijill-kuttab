#!/usr/bin/env python3
"""Drives the trial's release APK on an emulator, in airplane mode. Usage: emulator_test.py <apk> <screenshot directory>

An emulator result does not replace the test on the school's tablet.
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

APP = "dev.example.kuttabtrial"
MISTAKES = ["لحن جلي", "لحن خفي", "فتح", "وقف وابتداء", "أداء"]
apk, shots = sys.argv[1], Path(sys.argv[2])
shots.mkdir(parents=True, exist_ok=True)
failures = []


def adb(*args, text=True):
    return subprocess.run(["adb", *args], check=True, capture_output=True, text=text, timeout=90).stdout


def shell(command):
    return adb("shell", command)


def check(name, passed, detail=""):
    print(f"{'PASS' if passed else 'FAIL'}  {name}  {detail}", flush=True)
    if not passed:
        failures.append(name)


def shot(name):
    (shots / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p", text=False))


def nodes():
    for _ in range(5):
        try:
            shell("uiautomator dump /sdcard/ui.xml")
            tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml"))
            break
        except (subprocess.CalledProcessError, ET.ParseError):
            time.sleep(1)
    else:
        raise RuntimeError("The screen could not be read")
    found = []
    for node in tree.iter("node"):
        label = node.get("content-desc") or node.get("text") or ""
        if label:
            found.append((label, tuple(map(int, re.findall(r"\d+", node.get("bounds"))))))
    return found


def find(start, timeout=20):
    end = time.time() + timeout
    while True:
        seen = nodes()
        for label, box in seen:
            if label.startswith(start):
                return label, box
        if time.time() > end:
            shot("not-found")
            raise RuntimeError(f"Not on the screen: {start}. Seen: {[label for label, _ in seen]}")
        time.sleep(0.5)


def centre(box):
    return (box[0] + box[2]) // 2, (box[1] + box[3]) // 2


def tap(start):
    x, y = centre(find(start)[1])
    shell(f"input tap {x} {y}")


def totals():
    numbers = re.findall(r"\d+", find("على الشاشة")[0])
    return int(numbers[0]), int(numbers[1]), int(numbers[2])


def launch():
    print(shell(f"am start -W -n {APP}/.MainActivity | grep -E 'TotalTime|Status'").strip())
    find("أحمد")


def rotate(portrait):
    """Rotates the tablet, which is wide in its natural position, and fails when the screen did not follow."""
    shell(f"cmd window user-rotation lock {1 if portrait else 0}")
    for _ in range(10):
        time.sleep(1)
        width, height = screen_size()
        if (height > width) == portrait:
            time.sleep(1)
            return
    raise RuntimeError(f"The screen did not rotate: {width}x{height}")


def screen_size():
    return tuple(map(int, re.findall(r"cur=(\d+)x(\d+)", shell("dumpsys window displays"))[0]))


def main():
    shell("settings put system accelerometer_rotation 0")
    shell("cmd connectivity airplane-mode enable")
    adb("install", "-r", apk)
    adb("logcat", "-c")
    density = int(re.findall(r"\d+", shell("wm density"))[-1]) / 160
    print("Device locale:", shell("getprop ro.product.locale").strip())

    rotate(False)
    launch()
    shot("list-landscape")
    width = screen_size()[0]
    _, name = find("أحمد")
    check("The list runs right to left on an English device", name[2] > width * 0.8, f"name ends at {name[2]} of {width}")
    for _ in range(6):
        shell("input swipe 800 1300 800 300 80")
    time.sleep(1)
    shot("list-scrolled")
    rotate(True)
    find("الرقم")
    shot("list-portrait")

    tap("العدّادات")
    for portrait in (True, False):
        rotate(portrait)
        side = "portrait" if portrait else "landscape"
        find("على الشاشة")
        shot(f"counters-{side}")
        screen_width, screen_height = screen_size()
        seen = nodes()
        back = next((box for text, box in seen if text == "Navigate up"), None)
        check(f"The header runs right to left, {side}", back is not None and back[0] > screen_width * 0.8, str(back))
        for label in [*MISTAKES, "تراجع"]:
            box = next((box for text, box in seen if text.startswith(label)), None)
            inside = box is not None and box[0] >= 0 and box[1] >= 0 and box[2] <= screen_width and box[3] <= screen_height
            tall = box is not None and (label == "تراجع" or (box[3] - box[1]) / density >= 64)
            check(f"{label}: visible without scrolling, {side}", inside and tall, str(box))

    first, second = (centre(find(label)[1]) for label in ("فتح", "أداء"))
    tap("تصفير")
    time.sleep(1)
    start = time.time()
    loop = "i=0; while [ $i -lt 100 ]; do input tap {} {}; i=$((i+1)); done"
    shell(f"({loop.format(*first)}) & ({loop.format(*second)}) & wait")
    seconds = time.time() - start
    shell(f"am force-stop {APP}")
    launch()
    tap("العدّادات")
    on_screen, saved, _ = totals()
    check("200 fast taps survive a forced close right after the last one", (on_screen, saved) == (200, 200), f"kept {saved}, {200 / seconds:.0f} taps a second")

    for _ in range(3):
        tap("فتح")
    time.sleep(1)
    on_screen, saved, slowest = totals()
    check("Taps are saved", (on_screen, saved) == (203, 203), f"{on_screen} and {saved}, slowest write {slowest} ms")
    for _ in range(3):
        tap("تراجع")
    time.sleep(1)
    check("Undo goes back to the start of the session", totals()[:2] == (200, 200), str(totals()[:2]))
    shot("counters-after-undo")

    tap("مشاركة")
    time.sleep(3)
    shot("share-menu")
    top = shell("dumpsys activity activities | grep -m1 topResumedActivity")
    check("The share menu opens", APP not in top, top.strip())
    shell("input keyevent BACK")
    find("على الشاشة")
    shell("input keyevent BACK")

    tap("فحص قاعدة البيانات")
    find("نجح", 30)
    time.sleep(3)
    shot("database")
    results = [label for label, _ in nodes() if label.startswith(("نجح", "فشل"))]
    for result in results:
        check(f"Database: {result}", result.startswith("نجح"))
    check("All database checks ran", len(results) == 6, str(len(results)))
    shell("input keyevent BACK")

    tap("تصوير الصفحات")
    time.sleep(3)
    shot("scan")
    print("Scanner status:", [label for label, _ in nodes()])
    tap("صوّر صفحة")
    time.sleep(8)
    shot("scan-opened")
    print("After opening the scanner:", shell("dumpsys activity activities | grep -m1 topResumedActivity").strip())


try:
    main()
except Exception as error:  # the log below is still wanted
    check("The test ran to the end", False, repr(error))
crashes = adb("logcat", "-d", "-b", "crash")
(shots / "crash.txt").write_text(crashes)
check("No crash", APP not in crashes, crashes[:3000] if APP in crashes else "")
(shots / "react-native.txt").write_text(adb("logcat", "-d", "-s", "ReactNativeJS:V", "AndroidRuntime:E", "ExpoModulesCore:W"))
sys.exit(1 if failures else 0)
