# BeeNET - Campus Sports Hub

BeeNET is a modern campus athletic hub built for students to coordinate sports scrimmages, reserve campus court facilities, organize pick-up game sessions, and discuss training tips on an interactive forum.

This is a frontend-only demo (React + Vite). There is no backend: accounts and data are stored in your browser's localStorage and seeded with demo content on first visit, so each visitor gets their own sandbox. Clear site data to reset it.

## Getting Started

Requires [Node.js](https://nodejs.org/) v18+.

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

## Deploying

Import the repo on [Vercel](https://vercel.com/); it detects Vite automatically. Any static host works: `npm run build` outputs to `dist/`.

## Demo Credentials

Each department role unlocks specific screens:

| Department / Role | Email | Password |
| :--- | :--- | :--- |
| **Computer Science (Student)** | `kevinsukias27@gmail.com` | `user123` |
| **Admin** | `kevin.admin@binus.ac.id` | `admin123` |
| **Moderator** | `kevin.moderator@binus.ac.id` | `mod123` |

You can also use **"Create Account"** on the login screen to register your own account.
