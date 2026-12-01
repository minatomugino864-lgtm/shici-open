# Experimental native iOS app

This directory contains a small SwiftUI implementation derived from the public
product model of Shici Open. It is intentionally marked **experimental**.

## Status

- The pure `ShiciCore` package is covered by Swift Package Manager tests.
- The SwiftUI application source is included but was not compiled in this
  environment because full Xcode and an iOS SDK were unavailable.
- Signing, simulator execution, device installation, and App Store behavior
  remain manual acceptance items.
- This is not an App Store build and does not remove Apple's signing rules.

## Requirements

- macOS with full Xcode 16 or newer
- iOS 17+ simulator or signed device

## Run

```bash
cd ios
open ShiciOpen.xcodeproj
```

Select your own development team in Xcode. The repository deliberately contains
no team ID, provisioning profile, certificate, or private bundle identifier.

Run the core tests:

```bash
cd ios/ShiciCore
swift run ShiciSelfCheck
```

The XCTest/Swift Testing target is present for execution inside full Xcode. The
command-line self-check was run successfully with the available Swift toolchain.

## Current native scope

- bundled 40-word ECDICT sample and structured dictionary;
- local answers, editable review slider, system speech;
- saved word/phrase/example/note list;
- search and structured dictionary details;
- JSON word-list and dictionary import;
- local UserDefaults persistence and JSON backup export.

## Known limitations

- No cross-device sync.
- No CSV import on iOS yet.
- The Web app is the primary supported cross-platform release.
- Large dictionary storage and background migration are not yet optimized.
