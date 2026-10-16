# Stride: Supabase integration — cashar iyo setup

## Halka aynu joogno

**13 October 2026:** Stride wuxuu leeyahay Next.js frontend, API routes, Supabase clients, Auth callback, SQL migrations iyo database permissions. Project-ka **Stride Development** (TheTriers, London) hadda waa la abuuray. URL/publishable key waxaa lagu xidhay app-ka, 13 migration ayaa galay, Auth connectivity iyo hosted database permissions-na way gudbeen. Email confirmation iyo sign-in dhab ah waa la arkay; walkthrough-ga courses iyo groups wali wuu hadhay. Faahfaahin: [hosted verification](SUPABASE-HOSTED-VERIFICATION.md).

## Tusaale cusub: profile photo integration

1. **UI:** qofku `/account/edit` ayuu sawir ka doortaa. Browser-ku wuxuu hubiyaa format-ka iyo 5 MB limit-ka, kadib `FormData` ayuu diraa.
2. **API:** `POST /api/profile/photo` wuxuu hubiyaa origin-ka, session-ka `getUser()`, body size-ka iyo bytes-ka file-ka. Magaca file-ka ama user ID uu caller-ku soo diro laguma dhiso Storage path-ka.
3. **Storage:** sawirka waxaa lagu kaydiyaa `avatars/<verified-user-id>/avatar`. `upsert: true` wuxuu beddelaa sawirkii hore; INSERT, SELECT iyo UPDATE policies waxay dhammaantood ku xaddidan yihiin qofka leh path-ka.
4. **Muuqaal:** profile-ka iyo header/sidebar waxay sawirka ka akhriyaan `GET /api/profile/photo`. API-gu wuxuu akhriyaa sawirka user-ka login-ka ku jira; bucket-ku waa private, response-kuna cache kuma kaydsamo.
5. **Refresh:** markii upload-ku guulaysto, avatars-ka bogga ku jira dib ayay u akhriyaan sawirka. Reload-ka dambe wuxuu isla file-ka ka helaa Storage, sidaas darteed localStorage looma baahna.

Sawirka waxaa la kaydiyaa isla marka upload-ku dhammaado; **Save changes** wuxuu kaydiyaa magaca, bio-ga iyo interests-ka. Preview mode wuxuu kuu sheegayaa inaad sign-in samayso si photo loo kaydiyo. Account-kaaga real PNG upload-kiisa iyo inuu refresh ka dib ku sii muuqdo waa la xaqiijiyey.

## Course → planner → progress: sidee xogtu u socotaa?

```mermaid
sequenceDiagram
  participant U as User
  participant A as Next.js API
  participant D as Supabase
  U->>A: Add course (magac, platform, link)
  A->>D: Session check + INSERT courses
  U->>A: Plan session (course, taariikh, daqiiqo)
  A->>D: INSERT study_sessions (pending)
  Note over D: Qorshe keliya ma kordhiyo XP ama progress
  U->>A: Save study time / log completed units
  A->>D: complete_session RPC
  Note over D: Owner check, valid minutes, units limit, duplicate protection
  D-->>U: Refresh: activity, actual minutes, course progress
```

Course-ka Google UX ee account-kaaga ku jira wuxuu leeyahay **4 units = 4 modules**. Hal module oo dhammaaday waa 1 unit; 1/4 waa 25%. Daqiiqadaha aad baratay waxay cabbiraan study time, halka units-ku cabbiraan course completion. Timer summary-ga wuxuu leeyahay **Units completed in this session**: wakhtiga, units-ka iyo reflection-ka ayaa hal session loogu kaydiyaa. Haddii module-ku wali socdo, units-ka 0 ku daa. **Log progress** waxaa loo isticmaalaa waxbarasho aad timer-ka ka baxsan samaysay; ha ku celin isla session hore u kaydsan.

Coursera link-gu wuxuu kuu furayaa course-ka. Stride hadda ma laha API soo sync-gareeya Coursera completion percentage-ka. Hosted database rules-ka waxaa lagu xaqiijiyey rollback transaction; real course creation iyo refresh-na waa la xaqiijiyey. User-ku wuxuu doortay **13 October 2026, 8:00–9:00 PM Africa/Mogadishu**: hal 60-minute plan ayaa kaydsan, Planner-kuna waqtiga saxda ah ayuu muujiyaa. Real study save waxaa la xaqiijin doonaa marka qofku dhab ahaan session-ka wax ku barto.

Preview-gu xogta browser-ka ayuu ku kaydiyaa. Integration-ka live-ku xogta account-ka ayuu database-ka ku kaydiyaa; preview data si toos ah uguma wareegto account cusub.

## 1. Afarta qaybood ee aad fahmayso

| Qayb | Shaqadeeda | Tusaale Stride |
| --- | --- | --- |
| Frontend | Form-ka user-ku buuxiyo iyo screen-ka uu arko | Add a course |
| Next.js API | Hubiya xogta iyo qofka soo diray | `POST /api/learning` |
| Supabase Auth | Signup, login iyo aqoonsiga user-ka | Account ID iyo session |
| PostgreSQL + RLS | Kaydiya xogta; xaddida cidda akhrin/kori karto | Courses-ka user A kama muuqdaan user B |

**Integration** waxay ka dhigan tahay in qaybahaas wada shaqeeyaan. Form la sameeyey oo keliya ma aha database integration la xaqiijiyey.

```mermaid
sequenceDiagram
  participant U as User
  participant F as Stride frontend
  participant A as Next.js API
  participant S as Supabase Auth
  participant D as Database + RLS
  U->>F: Buuxi Add a course
  F->>A: POST /api/learning + session cookie
  A->>S: Hubi user-ka
  S-->>A: User ID
  A->>D: Kaydi course-ka user-kan
  D->>D: Hubi ownership / RLS
  D-->>A: Course la kaydiyey
  A-->>F: Natiijada
  F-->>U: Course-ka muuji
```

User ID-ga server-ku wuxuu ka helaa Auth. Form-ku ma dooran karo inuu course ku qoro account qof kale.

## 2. Samee Supabase project-ka

1. Fur [Supabase Dashboard](https://supabase.com/dashboard), samee account ama gal.
2. Create a new project; magaca tusaale ahaan **Stride Development**.
3. Dooro organization-kaaga iyo region-ka. Database password-ka kaydi meesha passwords-kaaga; uma baahnid inaad chat-ka geliso.
4. Sug inta project-ku diyaar noqonayo.
5. Ka raadi project-ka **Project URL** iyo **Publishable key** (Connect dialog ama API settings).

Publishable key-gu waxaa loogu talagalay frontend-ka. Secret/service-role key looma geliyo `NEXT_PUBLIC_*`; permissions-ka database-ka waxay ku tiirsan yihiin user identity iyo RLS. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).

## 3. Ku xidh code-ka

Fur `app/.env.local`. File-ku hore ayuu u jiraa; buuxi labada meelood ee madhan:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
APP_URL=http://127.0.0.1:3000
```

Labada `YOUR_...` waa placeholders; ku beddel kuwa project-kaaga. Ha beddelin `.env.example` si aad credentials-kaaga ugu kaydiso.

`NEXT_PUBLIC_` waxay tilmaamaysaa variables browser-ku isticmaali karo. Markaad `.env.local` beddesho, dib u bilow dev server-ka. [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables).

Laga bilaabo root folder-ka project-ka:

```sh
npm run backend:check
```

Command-ku wuxuu:

- hubiyaa URL/key-ga iyo format-kooda;
- diidaa secret/service-role key khalad lagu geliyey;
- sameeyaa Auth connectivity request oo read-only ah;
- kuu sheegaa haddii email confirmation required yahay.

**Ma abuuro user, ma geliyo SQL, mana xaqiijiyo migration/RLS/email delivery.** Marka URL/key maqan yihiin wuxuu ku dhammaadaa exit code 1; taasi waa “setup baa maqan”, ma aha npm failure.

## 4. Samee database tables-ka — migrations

Migration waa SQL file tilmaamaya sida database schema-ku isu beddelayo. Stride migrations-ka diyaarsan waxay abuuraan profiles, courses, sessions, groups, resources iyo permissions.

Terminal-ka, root project-ka ka gal `app`:

```sh
cd app
npx supabase login
npx supabase link
npm run db:plan
```

`link` wuxuu ku weydiinayaa project-kaaga. **Dooro Stride Development-ka cusub.** Database password haddii la waydiiyo, terminal-ka ku geli.

`db:plan` waa `db push --dry-run`: wuxuu kuu tusaa migrations-ka la gelin lahaa. Marka project-ku sax yahay oo plan-ka la eegay:

```sh
npm run db:push
npx supabase migration list
```

`db:push` wuxuu gelinayaa migrations-ka aan weli ku jirin project-ka linked ah. Kadib migration list-ka local iyo remote waa inay is waafaqaan. [Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations).

Migrations-ka code-ka ayaan mar dambe ku kordhinaynaa. Ha samayn tables-ka isla migrations-ka ku jira gacanta SQL Editor-ka, si migration history-gu u sii saxnaado.

## 5. Auth redirects iyo email

Supabase **Authentication → URL Configuration**:

| Setting | Development value |
| --- | --- |
| Site URL | `http://127.0.0.1:3000` |
| Redirect URL | `http://127.0.0.1:3000/auth/callback` |
| Redirect URL kale, haddii aad localhost isticmaasho | `http://localhost:3000/auth/callback` |

Isticmaal `127.0.0.1` marka aad Stride tijaabinayso si session cookie-gu isla origin ugu joogo.

Auth provider-ka Email ha shaqeeyo. **Email confirmation ON** waxay u baahan tahay inaad email-ka xaqiijiso ka hor login. OFF waxay kuu oggolaanaysaa inaad development flow-ga bilowdo adigoon confirmation email sugin. Local Docker config-ka hadda OFF ayuu yahay; hosted project-ka doorashadiisa Dashboard-ka ayaa laga dejinayaa.

Callback-ku code-ka email-ka kasoo noqda ayuu session u beddelaa. App-ku wuxuu kuu dirayaa onboarding haddii setup-ku dhiman yahay, ama dashboard haddii uu dhammaystiran yahay. SSR session-ku wuxuu ku shaqeeyaa cookies; proxy-gu wuxuu caawiyaa token refresh. [Supabase SSR](https://supabase.com/docs/guides/auth/server-side), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

Email configuration oo ON ah ma caddaynayso in fariintu gaadhay inbox-ka. Confirmation iyo password reset labadaba dhab u tijaabi; haddii delivery-gu shaqayn waayo, SMTP setup-ka eeg. LinkedIn waxaa loo diyaariyey guide gaar ah gudaha `app/docs/LINKEDIN-AUTH.md`; email signup/login ayaan marka hore xaqiijinaynaa.

## 6. Samee integration-ka ugu horreeya

Dib u bilow server-ka. Root project-ka:

```sh
npm run dev
```

Fur **http://127.0.0.1:3000/sign-up** — isticmaal real route-ka, kana bax `/preview/`.

1. Samee account adigoo isticmaalaya email aad leedahay.
2. Haddii confirmation ON yahay, fur email-ka iyo link-ga isla browser-ka.
3. Dhammaystir onboarding.
4. Add a course; geli course name iyo link.
5. Refresh page-ka: course-ku waa inuu soo noqdaa.
6. Log out, login mar kale: course-ku waa inuu ku jiraa account-ka.

Waxaad baranaysaa saddex arrimood: Auth ayaa aqoonsiga abuuray; API ayaa xogta u qoray user-ka saxda ah; database ayaa refresh/logout ka badbaadiyey.

## 7. Tijaabada laba account

Isticmaal laba email oo aad leedahay iyo laba browser profile, ama browser caadi ah iyo incognito.

| Ficilka | Waxa la filayo |
| --- | --- |
| A wuxuu kaydiyaa course | A keliya ayaa arka course-kiisa |
| B wuxuu galaa My Courses | Course-ka A kama muuqdo |
| A wuxuu abuuraa private group | A waa owner iyo member; public discovery kuma jiro |
| A wuxuu sameeyaa public group | B wuxuu ka helaa Discover groups |
| B wuxuu ku biiraa public group | B wuxuu arkaa resources/posts-ka member-ku heli karo |
| A wuxuu qaybiyay invitation private group | B waa inuu login sameeyaa oo si cad u aqbalaa invitation-ka |
| B wuxuu qoraa post/resource | A wuxuu arkaa xogta B; refresh kadib way jirtaa |
| A/B wuxuu beddelaa bio | Learner profile-ku wuxuu muujiyaa bio-ga la kaydiyey |

Email, timezone, private courses iyo personal study history laguma muujiyo public learner profile. Public profile RPC-gu wuxuu soo celiyaa magaca, bio-ga iyo learning interests-ka oo keliya.

## 8. Xaggee code-ka laga barta?

| Su’aasha | File-ka app/ ku jira |
| --- | --- |
| Signup/login sidee loo sameeyaa? | `app/api/auth/[action]/route.ts` |
| Email/OAuth link sidee session ugu noqdaa? | `app/auth/callback/route.ts` |
| Server-ku user-ka sidee u gartaa? | `lib/supabase/server.ts` |
| Session-ku sidee u refresh-gareeyaa? | `lib/supabase/proxy.ts` |
| Course sidee loo kaydiyaa? | `app/api/learning/route.ts` |
| Database permissions xaggee yaallaan? | `supabase/migrations/` |
| Public profile-ku xogtee soo celinayaa? | `supabase/migrations/20261013135437_public_learner_profiles.sql` |

Hab waxbarasho: raac **hal ficil** — Add a course — frontend → API → database → response. Marka aad fahanto, isla qaabka ayaa posts iyo resources u shaqeeyaan.

## 9. Haddii ay wax shaqayn waayaan

| Calaamad | Waxa la eegayo |
| --- | --- |
| “Accounts are not available yet” | `.env.local`, kadib dev server restart |
| Auth check HTTP 401 | Key-gu ma yahay publishable/anon-ka isla project-kan? |
| Signup works; profile/data fails | `migration list`: migrations-ka oo dhan ma yaallaan remote? |
| Login email link fails | Redirect allowlist, origin iyo link dhacay |
| Data only exists in one browser | Ma ku jirtaa `/preview/` halkii real route? |
| User B wuxuu arkaa private course-ka A | Integration-ku ma gudbin tijaabada ownership; baar RLS ka hor launch |

## Waxa xiga

Project creation iyo URL/key kadib: migrations → real signup → onboarding → course persistence → two-account groups/profiles. Rankings XP, notification delivery, photo upload iyo deployment waa shaqooyin kale; connection check-ku ma dhammaystirayo kuwaas.
