#!/usr/bin/env python3
"""
Patch node_modules/@capacitor/android/capacitor/build.gradle:

1. Remove its `buildscript { ... }` block (which re-declares AGP and conflicts
   with the root project's AGP classpath in Gradle 8.x, causing
   "No variants exist"), while preserving the `kotlin_version` ext.
2. Apply the `org.jetbrains.kotlin.android` plugin so the library produces
   variants carrying the kotlin platform-type attribute (androidJvm) that the
   consumer (:app) requests — otherwise variant matching fails with
   "No matching variant of project :capacitor-android".

Usage: python3 scripts/patch-capacitor-android.py [path]
Defaults to node_modules/@capacitor/android/capacitor/build.gradle.
"""
import sys

path = sys.argv[1] if len(sys.argv) > 1 else "node_modules/@capacitor/android/capacitor/build.gradle"

try:
    s = open(path).read()
except FileNotFoundError:
    print(f"NOT FOUND: {path}")
    sys.exit(0)

lines = s.split("\n")
out = []
i = 0
removed = False
while i < len(lines):
    if not removed and lines[i].strip() == "buildscript {":
        depth = 1
        j = i + 1
        while j < len(lines) and depth > 0:
            depth += lines[j].count("{") - lines[j].count("}")
            j += 1
        # Preserve the kotlin_version ext that lived inside the buildscript block.
        out.append(
            "ext { kotlin_version = project.hasProperty(\"kotlin_version\") ? rootProject.ext.kotlin_version : '1.9.25' }"
        )
        removed = True
        i = j
        continue
    out.append(lines[i])
    i += 1

patched = "\n".join(out)

# Apply the kotlin-android plugin so the library produces variants with the
# kotlin platform-type attribute (the consumer :app requests androidJvm).
if "apply plugin: 'org.jetbrains.kotlin.android'" not in patched:
    patched = patched.replace(
        "apply plugin: 'com.android.library'",
        "apply plugin: 'com.android.library'\napply plugin: 'org.jetbrains.kotlin.android'",
        1,
    )

open(path, "w").write(patched)
if removed:
    print("patched: removed buildscript + applied kotlin-android")
else:
    print("patched: applied kotlin-android (no buildscript block found)")
