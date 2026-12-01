# Privacy and data ownership

## What Shici stores

All of the following stay in the current browser profile:

- imported word lists;
- imported dictionaries;
- learning progress;
- favorites and notes;
- daily goal, pronunciation preference and review intervals;
- last successful backup metadata.

There is no account, analytics SDK, telemetry endpoint, remote font, remote image
loader, or application backend in 0.1.0.

## Network behavior

The static host serves application code and the bundled demo assets. Imported
dictionary HTML is stripped of images and external loading attributes before
render. Links inside imported HTML are disabled from navigation.

System speech is synthesized by the user's browser/OS. Whether the operating
system uses an on-device or online voice is controlled by that platform, not by
Shici.

## Clearing data

Safari may remove site storage under pressure or after a period without use.
Private browsing data can expire when the session ends. Clearing website data or
uninstalling the PWA can delete IndexedDB.

Export a complete JSON backup regularly. Backups contain private notes and study
history; treat them like personal documents.

## No cloud sync

0.1.0 never claims cross-device sync. A future self-hosted sync option must be
explicitly configured by the user and must not silently upload local data.
