# Manual acceptance

Public URL: `https://minatomugino864-lgtm.github.io/shici-open/`

## iPhone / Safari

1. Open the URL in Safari while online.
2. Wait for the first study card and answer one question.
3. Tap Share → Add to Home Screen.
4. Close Safari and open the new Home Screen icon.
5. Confirm the app opens without browser chrome.
6. With the app loaded once online, enable Airplane Mode and relaunch.
7. Confirm the starter word list and already-seen dictionary data are usable.
8. Record one answer offline, reload, and confirm the progress remains.
9. Disable Airplane Mode, export a backup, and check the downloaded JSON.

Expected limitations:

- system speech behavior is controlled by iOS voice settings;
- clearing Safari website data removes IndexedDB and requires backup import;
- newly imported large dictionaries are not guaranteed to fit every device quota.

## Desktop

1. Open the public URL in Chrome or Edge.
2. Use the install control in the address bar.
3. Launch the installed app in its own window.
4. Add a word list, switch to it, answer a question, and reload.
5. Disable network access and reopen the installed app.

## Native iOS

The `ios/` source is experimental and was not compiled in this environment
because full Xcode was unavailable. A verifier should:

1. open `ios/ShiciOpen.xcodeproj` in Xcode;
2. select their personal development team;
3. build for an iOS 17+ simulator;
4. run the included unit tests;
5. install on a signed device only with their own Apple signing setup.

The MIT license does not remove Apple signing or provisioning requirements.
