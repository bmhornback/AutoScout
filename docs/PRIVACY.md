# Privacy and security

AutoScout stores private VINs, contacts, evaluations, photographs, and notes in browser IndexedDB on the current device. GitHub Pages receives static code only; AutoScout does not automatically transmit user data.

Browser storage is **not encrypted by this application**. Anyone with device/browser profile access may be able to view it, and the browser or user can clear it. PWA reinstalls, private browsing, quotas, and operating-system cleanup can affect retention.

## Required practices

- Use a secured device and browser profile.
- Export versioned JSON backups regularly and store them securely.
- Do not upload backups or user screenshots to this public repository.
- Review external links and provider terms before sharing VINs.
- Never enter secrets or API keys in the application.

Imported text and file metadata are treated as data. CSV export neutralizes formula-leading characters. Photos remain in local IndexedDB unless explicitly exported by the user in a future supported backup format.
