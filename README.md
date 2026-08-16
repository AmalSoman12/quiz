# 🇮🇳 MALLU BONDSPHERE — Independence Day Quiz

A timed Independence Day quiz designed for Firebase Hosting + Firebase Authentication + Cloud Firestore.

## Features
- Google sign-in / unique Firebase UID
- 20 randomized questions
- 15-second per-question timer
- Automatic forwarding when time reaches zero
- No back navigation
- Randomized answer order
- Full-screen attempt (where the browser permits it)
- Copy/cut/paste/select/right-click shortcuts blocked during quiz
- Focus/tab/window changes recorded as suspicious events
- Automatic scoring
- Firestore leaderboard
- Questions and timer are easy to edit in `questions.js`

## Important anti-cheat limitation
A normal website cannot guarantee that a participant cannot take a screenshot, use another device, use developer tools before loading the quiz, or bypass browser restrictions. The app therefore records focus changes and disables common browser actions, but it is not a certified proctoring/lockdown system.

## Firebase setup
1. Create a Firebase project.
2. Add a Web App and copy its config into `firebase-config.js`.
3. In Firebase Authentication, enable the **Google** provider.
4. Create Cloud Firestore in production/locked mode.
5. Deploy `firestore.rules`.
6. Add your hosting domain to Authentication → Settings → Authorized domains if required.
7. Deploy the folder with Firebase Hosting.

Official Google/Firebase documentation:
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/firestore/security/overview

## Change quiz settings
Open `questions.js`:
- `secondsPerQuestion: 15` changes the timer.
- `questionCount: 20` changes the number of questions selected.
- Replace/edit the `QUESTIONS` array to create your own quiz.
