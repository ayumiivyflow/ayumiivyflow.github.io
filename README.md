# Ivy Flow

Ivy Flow is a web application for menstrual and reproductive health management, built as a BCSIT Project II at Himalayan College of Management (KLUST).

## Features

- **Sign up and sign in** with Firebase Authentication. Each account sees only its own data, from any device.
- **Cycle tracking and predictions:** log period start date, length and symptoms. The app estimates the next period, ovulation day and fertile window, and shows them on a calendar.
- **Pregnancy tracking:** due date (LMP + 280 days), current week and trimester, and weekly milestones.
- **Educational articles:** read and save articles, including one on menstrual taboos in Nepal.
- **Community forum:** posts and replies, anonymous posting, reporting, and admin moderation (hide or delete).
- **Reminders:** browser notifications before the next period and when the fertile window starts.
- **Nepali calendar and language:** switch between AD and Bikram Sambat (BS) dates, and between English and Nepali.
- **Partner mode:** off by default. You choose what is shared, and you can stop at any time. The partner link works on any device.
- **Health contacts:** Nepal emergency numbers, plus your own health posts and FCHVs.

## Running it

Visit the hosted version: https://ayumipraisedmedia-coder.github.io/ivy-flow/

To run it locally, serve the folder with any static web server (for example `python3 -m http.server`) and open `http://localhost:8000`. An internet connection is needed because the app uses Firebase.

## Technology

- HTML, CSS and JavaScript (no build step), hosted on GitHub Pages.
- **Firebase Authentication** (email and password) for accounts.
- **Cloud Firestore** for each user's data (`users/{uid}`), the forum (`forum`), Partner Mode snapshots (`shares/{code}`) and the forum admin (`meta/admin`).
- Access is controlled by `firestore.rules`: each user can read and write only their own data; the first account to sign up becomes the forum admin.
- Language and calendar settings are kept in the browser (localStorage).

## Notes

- Predictions are estimates and are not medical advice.
- Check the Bikram Sambat conversion table in `js/bs-calendar.js` against an official Nepali calendar before relying on it.
