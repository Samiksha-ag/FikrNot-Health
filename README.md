# FikrNot: pakka doctor, paas mein

FikrNot is a full-stack web app that helps families in low-income urban neighbourhoods in India find **verified** doctors and labs nearby, compare lab test prices, book a visit and get prescribed medicines delivered by verified medical stores. It is built for people with low digital literacy: Hindi and English, big buttons, little text, mobile-first, and light and dark mode.

**Live app:** [fikrnot.vercel.app](https://fikrnot.vercel.app) · **API health check:** [fikrnot-api.onrender.com/api/health](https://fikrnot-api.onrender.com/api/health)

> The API runs on Render's free plan, so the first request after a quiet period can take up to a minute while the server wakes up.

> FikrNot is a demo project. It does not diagnose or prescribe. In an emergency, call **108** or go to the nearest hospital.

---

## The problem

In many urban bastis, the nearest "doctor" may have no real medical degree, and lab prices for the same test can differ several times over. Families cannot easily check:

- Is this doctor really qualified and registered?
- Does the clinic actually exist at this address?
- Which nearby lab is cheapest for a CBC or sugar test?
- Which type of doctor should I go to for this problem?

FikrNot answers these questions and shows **only providers that an admin has verified**.

## Features

| For | What they can do |
|---|---|
| **Patients** | Find verified doctors near them on a map (filter by fee, specialty, language, gender) · Compare nearby labs for a test by price and distance · Book a doctor visit or a lab test (with home collection) · Rate a visit after it is completed · Report a problem privately to admins · Ask the AI assistant which type of doctor to see · Send a prescription photo to nearby verified medical stores, compare their prices and get the medicines delivered (cash on delivery) |
| **Doctors** | Apply with identity, medical registration and clinic proof · See their verification status · Accept, complete or cancel bookings · Refer a patient to hospital in one click · Reply to ratings |
| **Labs** | Apply for verification · Set prices, report time and home collection for each test · Manage bookings |
| **Medical stores** | Apply with drug licence, registered pharmacist and shop proof · Check each prescription and send a price, or decline with a reason · Pack and deliver the orders patients choose |
| **Admins** | Review doctor, lab and medical store applications with documents and register links · Approve, reject or suspend with a reason · Handle complaints (urgent first) · Every admin action is saved in an append-only audit log |

## Safety and trust design

This is the core of the project.

**1. Verification first.** A doctor appears to patients only after an admin checks three things:

| Check | How |
|---|---|
| Identity | Masked Aadhaar upload, **only the last 4 digits stored** (never the full number), and a live selfie |
| Medical registration | Registration number + State Medical Council, checked against the NMC Indian Medical Register; the name must match the identity |
| Clinic exists | In-app photos with GPS position, address proof and a map pin |

Private documents are stored on Cloudinary as private files. Admins see them only through short-lived signed links. Every approval gets a re-check date (`reVerifyBy`), shown to the doctor and on the public profile.

**2. Danger-sign check before every booking and before the AI.** If the patient ticks a red flag (chest pain, breathing trouble, fits, heavy bleeding and so on), booking is blocked and the app shows **Call 108 / nearest hospital**. The list is a placeholder until a doctor reviews it.

**3. Fair ratings.** A patient can rate only a **completed** visit, once, within 30 days. They rate behaviour, waiting time, explanation and fee fairness, **not "was I cured"**. Serious problems go to admins as private complaints, not public reviews.

**4. Safe account recovery.** "Forgot password" emails a 6-digit code, only to an email the person has already verified. The code is stored as a keyed hash, works for 10 minutes and allows 5 guesses. The form gives the same answer whether or not an account exists. After a reset, every older login session stops working.

**5. Demo data is never called "verified".** The sample doctors and labs on the live site carry a **Demo** badge *instead of* the Verified badge. Search results that include them say so, and their profiles state clearly that they are not real. No real doctor's data is scraped or imported.

**6. Medicine delivery follows Indian pharmacy rules.** The patient uploads a prescription, up to 5 nearby verified stores that deliver there send a price, and the patient picks one. A **Best price** tag marks the lowest total (medicines + delivery) among stores that have every medicine, but the patient may choose any store.

| Rule | How the app enforces it |
|---|---|
| Only licensed stores | A store appears only after an admin checks its retail drug licence, its registered pharmacist (State Pharmacy Council) and shop photos with GPS |
| A pharmacist checks every prescription | A store cannot send a price until it ticks "our registered pharmacist has checked this prescription" |
| No Schedule X or narcotic (NDPS) medicines | The store must confirm the order has none, or decline it with that reason |
| No AI near prescriptions | Nobody but the store's pharmacist reads the prescription. The AI assistant never sees it |
| Privacy | The prescription is a private file. Only the asked stores see it while the request is open, then only the chosen store. Stores never see each other's prices. The patient's phone and address go only to the chosen store. The photo is deleted when the order is cancelled, 7 days after delivery, or when an unanswered request closes after 48 hours |
| Not for emergencies | The danger-sign check runs first, and the order page reminds the patient to call 108 if they feel worse |
| Fair to the patient | Cash on delivery; the patient can cancel until the store packs the order |
| Know who is coming | When the store sends the order out, it must enter the delivery person's name, mobile number and a time ("reaches in about 30 min"). The patient sees "Expected by 4:30 pm", minutes left and a **Call** button. The number is hidden again once the order is delivered |

## AI assistant (follows India's Telemedicine Practice Guidelines 2020)

The assistant helps a patient choose the **type** of doctor, or find the lab test they asked for. It **never diagnoses, never names medicines, and never invents providers**.

```
Patient text
   │
   ▼
1. Red-flag checklist + danger words (English / Hindi / Hinglish), checked in code
   │   └─ match → "Call 108 / go to hospital". The AI is NOT called.
   ▼
2. Mask phone numbers, emails and ID numbers before the text leaves the server
   ▼
3. Google Gemini with a strict system prompt and a JSON schema:
   { needsHospital, doctorType (fixed list), tests (catalog names only), message }
   ▼
4. Backend validates every field again, and a filter blocks medicine names,
   doses and diagnosis phrases in the message
   ▼
5. Real verified doctors and labs nearby from MongoDB ($geoNear)
   ▼
6. "Not medical advice" disclaimer added to every answer
```

- The API key stays on the server only. The route is for logged-in patients with a verified phone, and is rate-limited per user and per IP.
- The filter also blocks home remedies and "give / drink this" advice (ORS, kadha, steam...), because that is treatment too.

**Speed.** Answers usually take 1 to 5 seconds (an early version took up to 18):

| Problem | Fix |
|---|---|
| The model "thinks" before answering | Thinking level set to `LOW`: the task is simple |
| The main model is often busy (503) or out of free quota (429) | Two small, fast fallback models are tried in turn. After a failure, the main model is skipped for 2 minutes (circuit breaker), so nobody waits for it to fail again. A model that rejects our request settings (400) is asked once more with a plain JSON request, and answers with the wrong shape are thrown away |
| The same questions come up again and again | Answers are cached for 30 minutes, keyed by a hash of the text (the patient's words are not stored). Doctors and labs are always looked up fresh |
| A wait feels like a hang | The chat shows what is happening ("Reading your message…", "Finding doctors near you…") |

If both models fail, the patient gets plain **"Nearest doctor"** and **"Cheapest lab test"** buttons. The app works fully without the AI.

## Screenshots

| Doctor search (map + list) | AI assistant | Lab price comparison |
|---|---|---|
| ![Doctor search](docs/screenshots/doctor-search.png) | ![AI assistant](docs/screenshots/assistant.png) | ![Lab prices](docs/screenshots/lab-compare.png) |

| Doctor profile | Danger-sign check | Hindi on a phone |
|---|---|---|
| ![Doctor profile](docs/screenshots/doctor-profile.png) | ![Red-flag check](docs/screenshots/red-flags.png) | ![Hindi mobile](docs/screenshots/mobile-hindi.png) |

## Try the demo

The live site has demo doctors, labs and medical stores around a few Delhi neighbourhoods (Paharganj, Laxmi Nagar, Seelampur and others). Open the [login page](https://fikrnot.vercel.app/login) and use **Try a demo in one click**. No sign-up, no password.

| Demo role | What you can try straight away |
|---|---|
| Patient | A fresh account with a finished visit ready to rate. Search, the danger-sign check, booking a demo doctor or lab, the AI assistant, a private complaint, ordering medicines (the demo stores reply with sample prices at once) |
| Doctor | A new booking request waiting: accept, complete or refer to hospital |
| Lab | A test booking waiting, and the lab's price list |
| Medical store | A new medicine request to check and price, and a confirmed order to pack and deliver |
| Admin | A pending doctor, lab and medical store application to approve or reject, complaints and the audit log |

**A 3-minute path for reviewers** (open the API [health check](https://fikrnot-api.onrender.com/api/health) first if the server is asleep):

| # | Do this | What it shows |
|---|---|---|
| 1 | Login page → **Patient** | One-click demo account with sample data |
| 2 | **Assistant** → tick **Chest pain** | Danger signs block everything and show only **Call 108** |
| 3 | Go back, tick nothing, type "skin rash and itching for a week" | Doctor **type** only, no diagnosis or medicine, results honestly labelled Demo |
| 4 | **Find doctors** → book **Dr. Anjali Verma (Demo)**, the General Physician (the doctor behind the **Doctor** demo button) | Danger-sign check again, then day and time |
| 5 | **Exit demo** → **Doctor** → accept your request | The doctor side of the same booking |
| 6 | **Exit demo** → **Admin** → open the pending doctor | Documents, NMC register link, checklist, approve or reject with a reason, audit log |

**Medicine delivery in 2 minutes:**

| # | Do this | What it shows |
|---|---|---|
| 1 | Login page → **Patient** → **Medicines** → "None of these, continue" | Danger-sign check first, then the 3 demo stores that deliver to central Delhi |
| 2 | **Send to 3 stores** (a sample prescription is used, nothing is uploaded) | Three prices at once. **Best price** goes to the cheapest store that has *every* medicine, not to the cheaper store with one missing |
| 3 | Choose **Demo Sehat Medical Store** (the store behind the **Medical store** demo button) | Order confirmed, the store's phone number, cash-on-delivery total |
| 4 | **Exit demo** → **Medical store** → **To deliver** | The store now sees the address and phone. Mark it packed, then **Out for delivery** (enter a made-up delivery person and number), then delivered |
| 5 | **New** tab → **See prescription and send price** | The pharmacist ticks are required before a price can be sent |

How demo data is kept apart from real data:

- Demo accounts only see records marked Demo. The demo admin cannot open, approve or suspend a real doctor or lab, and does not see real patients' complaints or real admins' actions.
- A demo patient can book only demo providers, and a real patient cannot book a demo provider. So nobody using the shared demo doctor login can ever see a real patient's details.
- Each "Patient" click creates a new temporary account, deleted with its bookings after 24 hours, so testers never see each other's data.
- The doctor, lab, medical store and admin demos refill themselves: a new request or pending application appears when the old one has been handled.
- Demo medicine orders never carry a real prescription. The shared demo store account is public, so every demo order uses one sample prescription drawing marked SAMPLE, and the address field starts with a made-up demo address.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19 (Vite), Tailwind CSS v4, React Router, Axios, Context API, Leaflet + OpenStreetMap (react-leaflet) |
| Backend | Node.js, Express 5, Mongoose, JWT, bcrypt, Multer, Cloudinary, express-validator, helmet, cors, express-rate-limit |
| Database | MongoDB Atlas, with a `2dsphere` index and `$geoNear` for nearby search (GeoJSON order is `[longitude, latitude]`) |
| AI | Google Gemini (free tier) through `@google/genai`, called only from the backend |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project structure

```
fikrnot-health/
├── client/                 # React app (Vite)
│   ├── public/demo/        # "Demo photo" placeholders and the SAMPLE prescription
│   └── src/
│       ├── pages/          # Patient, doctor, lab, medical store and admin screens
│       ├── components/     # Shared UI (map, search cards, booking, ratings...)
│       ├── i18n/           # English + Hindi translations
│       └── api/client.js   # Shared Axios client
└── server/                 # Express API
    ├── scripts/            # create-admin, seed-tests, seed-demo, sync-indexes
    └── src/
        ├── models/         # Mongoose models
        ├── controllers/    # Route handlers
        ├── services/       # search, ai (Gemini), storage (Cloudinary), notify, medicine orders, demo
        ├── middleware/     # auth, role check, validation, rate limits, uploads
        ├── validators/     # express-validator rules
        └── utils/          # aiSafety, booking rules, dates, audit log...
```

## Run it locally

Needs Node.js 20+ and a MongoDB Atlas database (the free tier is enough).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # fill in the values (see below)
npm run seed-tests          # test catalog (CBC, HbA1c, TSH...)
npm run seed-demo           # optional: demo doctors, labs and medical stores in Delhi
npm run create-admin        # create your admin account
npm run dev                 # http://localhost:5000/api/health

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5173
```

### Environment variables

| Server (`server/.env`) | What it is |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | 32+ random characters |
| `CLIENT_URL` | Frontend URL allowed by CORS |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Document and photo uploads |
| `AI_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL` | Google Gemini key from Google AI Studio, the main model, and fast models (comma-separated) tried when the main one is busy (both optional; `AI_FALLBACK_MODEL=off` turns the fallback off) |
| `SMS_PROVIDER`, `EMAIL_PROVIDER`, `BREVO_API_KEY`, `EMAIL_FROM` | OTP delivery (`demo` shows verification codes on screen). Password reset codes are only ever emailed, so set `EMAIL_PROVIDER=brevo` for "Forgot password" to work |
| `DEMO_LOGIN` | `on` shows the one-click demo buttons (demo data from `seed-demo`), `off` hides them |

| Client (`client/.env`) | |
|---|---|
| `VITE_API_URL` | Backend URL ending in `/api` |

`.env` files are never committed. Each folder has a `.env.example` with placeholders.

Remove the demo data any time with `npm run seed-demo -- --remove`.

## Known limitations

Being honest about what this demo does not do yet:

| Area | Today | Why |
|---|---|---|
| Providers | Only sample **Demo** doctors, labs and medical stores are listed. No real provider has been verified yet | Real doctors must apply and pass the admin checks; no data is scraped |
| Mobile OTP | Shown on screen in a "Demo" box, not sent by SMS | Indian SMS needs TRAI DLT registration (a registered business). Firebase phone sign-in avoids DLT but needs a paid billing plan (about ₹6 per SMS in India), which a free demo should not take on. Email codes are really sent (Brevo) |
| Forgot password | Works only for accounts with a verified email | Reset by SMS comes with real SMS delivery |
| Verification | Admins check documents and the NMC register by hand | No public NMC API; Aadhaar e-KYC needs licensed access |
| Danger-sign list | A first version, not yet reviewed by a doctor | Must be signed off by practising doctors before real use |
| AI | Free-tier Gemini: sometimes busy; a smaller fallback model answers then | No paid plan in a demo project |
| Server | Render free plan sleeps; the first request can take up to a minute | Free hosting |
| Languages | English and Hindi only; translations not yet checked with real users | |
| Medicine delivery | Cash on delivery only. No live GPS tracking on a map: the patient gets the delivery person's name, number and expected time, and the order page refreshes every 20 seconds. The store updates the status by hand. The pharmacist check is the store's own declaration | Online payments and rider tracking are out of scope; the store stays legally responsible for dispensing |
| Payments, SMS reminders, chat with the doctor | Not built | Out of the MVP scope |

## Future scope

- Real Aadhaar offline e-KYC and an automatic NMC registry check
- Real SMS OTP: Firebase phone sign-in for a quick start, then a DLT-registered Indian gateway (e.g. MSG91, about ₹0.2 per SMS) at scale. With a gateway, only `sendSms` in `server/src/services/notify.js` changes. Also WhatsApp / missed-call booking
- Online payments
- Hindi voice input for the assistant
- Doctor home visits (with SOS and live location) and an ambulance network
- Medicine delivery: online payment, live rider location on a map (needs a small app for delivery people that shares their phone's GPS), and a doctor's e-prescription sent straight to the store
- Red-flag list and AI rules reviewed and signed off by practising doctors

---

Built as a resume project by [Samiksha-ag](https://github.com/Samiksha-ag).
