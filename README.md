# Ivy Flow

Ivy Flow is a web application for menstrual and reproductive health management, built as a BCSIT Project II at Himalayan College of Management (KLUST).

## Features

- **Sign up and sign in** with a personal profile. Each account sees only its own data.
- **Cycle tracking and predictions:** log period start date, length and symptoms. The app estimates the next period, ovulation day and fertile window, and shows them on a calendar.
- **Pregnancy tracking:** due date (LMP + 280 days), current week and trimester, and weekly milestones.
- **Educational articles:** read and save articles, including one on menstrual taboos in Nepal.
- **Community forum:** posts and replies, anonymous posting, reporting, and admin moderation (hide or delete).
- **Reminders:** browser notifications before the next period and when the fertile window starts.
- **Nepali calendar and language:** switch between AD and Bikram Sambat (BS) dates, and between English and Nepali.
- **Partner mode:** off by default. You choose what is shared, and you can stop at any time.
- **Health contacts:** Nepal emergency numbers, plus your own health posts and FCHVs.

## Running it

Open `index.html` in a web browser, or visit the hosted version. Nothing needs to be installed.

## Technology

HTML, CSS and JavaScript. In this version, data is stored in the browser (localStorage). All storage goes through the functions at the top of `js/app.js`, so it can be moved to Firebase Authentication and Cloud Firestore.

## Notes

- Predictions are estimates and are not medical advice.
- Check the Bikram Sambat conversion table in `js/bs-calendar.js` against an official Nepali calendar before relying on it.
