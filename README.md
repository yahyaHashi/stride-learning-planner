# Stride learning planner

A personal learning planner and study-group community for courses on any platform. Built with **Next.js, TypeScript and Supabase**; production hosting target: **Vercel**. The active application is `app/`.

## Start the app

Use Node.js 22.x. From this folder:

```sh
npm --prefix app ci
npm run dev
```

Open http://127.0.0.1:3000. Real account configuration is in the ignored `app/.env.local`; `.env.example` documents the required variables. Development previews are separate and unavailable in production.

Google/email sign-in, courses, Planner, saved study summaries/history, study groups, resources, real rankings, profile photos and in-app notifications are connected. Phone layouts are implemented. A hosted release candidate is available at [stride-chi-plum.vercel.app](https://stride-chi-plum.vercel.app). The owner confirmed hosted Google sign-in and the existing course. The owner reports Google Audience is In production. Privacy Policy and Terms version 1.0 are published for the 18+ release, operated by Yahye Abdi Hashi. Fresh-account public signup verification remains; email/push study reminders are unavailable.

- [Current readiness and six-stage verification](docs/REAL-APP-READINESS.md)
- [Application setup](app/README.md)
- [Vercel deployment runbook](app/docs/DEPLOYMENT.md)
- [Supabase integration lesson (Af-Soomaali)](docs/SUPABASE-INTEGRATION-SO.md)
- [Product brief](docs/PRODUCT.md)
- [Technical decisions](docs/TECH-STACK.md)
- [Design references](website%20screens%20and%20briefs/00-screen-order.md)

The previous Sites scaffold is archived inside `app/legacy/sites`; it is not the active deployment target.
