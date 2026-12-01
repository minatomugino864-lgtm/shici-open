# Security policy

## Supported version

Security fixes are applied to the latest release on `main`.

## Report privately

Please use GitHub's **Report a vulnerability** / private security advisory flow
for this repository. Do not include exploit details, private dictionary content,
learning records, or credentials in a public issue.

Include:

- affected version or commit;
- browser and operating system;
- a minimal reproduction;
- expected and observed behavior;
- security impact;
- whether untrusted dictionary or word-list input is required.

## Threat model

Imported dictionaries and word lists are untrusted input. Current safeguards
include:

- a 50 MB import limit;
- entry-count and nesting limits;
- HTML sanitization with DOMPurify;
- removal of scripts, event handlers, images, media, iframes, forms, and
  style/URL-loading attributes;
- no ZIP import, and therefore no archive path traversal;
- no automatic upload of imported resources;
- IndexedDB storage scoped to the current origin.

The application has no server, authentication backend, or secret key in 0.1.0.
Anyone who can execute JavaScript in the site origin can read its local data,
as with any browser app. Host the built files from a trusted HTTPS origin and
protect exported JSON backups as private data.
