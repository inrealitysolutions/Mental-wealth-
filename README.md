# Mental Wealth 🌸

A soft, daily companion for gratitude, reflection, and manifesting your dreams. Meet **Luna** — your warm AI friend who listens and asks the right questions.

## What's in the app

- **Today** — write at least 3 gratitudes, log what you accomplished, set tomorrow's intention, do a mood check, and answer Luna's daily prompt.
- **Luna** — chat with a friendly female AI. Works out of the box with a warm rule-based persona; paste a Claude API key in Settings to get full conversational replies.
- **Journal** — easily browse and search every past day.
- **Dreams** — your becoming, your year goals, your big dream, and one small step this week. Plus a manifestation line to read aloud.
- **Settings** — choose your reminder times (defaults: **6:00 AM** and **9:00 PM**), enable notifications, manage your API key, export/import/reset your data.

## Running it

It's a static site — no build step.

```bash
# Pick any static server. For example:
python3 -m http.server 8000
# then open http://localhost:8000
```

To get reliable reminders even when the app is closed:
1. Open the app in a mobile browser (Chrome on Android works best for scheduled notifications).
2. Use "Add to Home Screen" / "Install app".
3. Open it once from your home screen, enable reminders in **Settings**.

> **Reminder caveat (honest):** Browsers don't allow truly background-scheduled notifications without a push server. On Chromium, the experimental **Notification Triggers** API is used when present (fires while the app is closed). Elsewhere, reminders only fire while the app is open in a tab. Installing as a PWA is the most reliable path.

## Your data

Everything is stored locally in your browser (`localStorage`). Nothing is sent anywhere unless you add a Claude API key — and even then, only your chat goes to Anthropic's API directly from your device.

## Tech

Plain HTML + CSS + vanilla JS + a small service worker. No dependencies, no tracking.
