# FikrNot – Project Guide for Claude

FikrNot is a verified, affordable basic-healthcare platform for low-income urban neighbourhoods in India. Patients find nearby **verified** doctors and labs, compare lab test prices, and book visits. An AI assistant helps patients pick the right type of doctor and an affordable verified lab. **It never diagnoses or prescribes.**

- Tagline: "FikrNot — pakka doctor, paas mein."
- Type: full-stack web app (MERN), built as a resume project
- Goal: 5-day MVP with live deployment
- Folder / repo name: `fikrnot-health`

---

## How to work with me (the developer)

1. **Talk to me in Hinglish ("WhatsApp language")**: casual Hindi + English in Roman script. Code, comments and docs stay in English.
2. **Before using any new tool, library or service, explain it first in 3 short points:**
   - What it is
   - Why we are using it (vs alternatives)
   - What exactly we will build with it in this project
   Then write the code. I need to explain every part of this project in interviews.
3. **Never run `git push`, never create or change anything on my GitHub.** I push myself. You may run local git commands (`git init`, `git status`, `git add`, `git commit`) only when I ask, and you can tell me the push commands to run.
4. **Only work inside this project folder.** Install only what the project needs (npm packages inside `client/` or `server/`). Before installing anything, list the packages and why, and wait for my OK. Never install anything globally or outside this project without asking.
5. Give **complete files**, not partial snippets, when you show code in chat.
6. Work step by step, following the 5-day plan below. After each step, tell me how to test it and what "done" looks like.
7. Never commit secrets. `.env` stays out of git; keep a `.env.example` with placeholder values.

---

## Product rules (do not break these)

### Scope: basic healthcare only
- In scope: fever, loose motions, cough and cold, minor skin problems, BP and sugar check-ups, routine blood tests.
- Out of scope: emergencies, surgery, pregnancy complications, serious chronic cases → redirect to hospital / call 108.

### Verification-first
A doctor appears to patients only after an admin verifies:
1. Identity: masked Aadhaar upload + last 4 digits only (**never store the full Aadhaar number**) + live selfie.
2. Medical registration: registration number + state medical council, checked by admin against the NMC register; name must match identity.
3. Clinic existence: in-app geotagged photos, address proof, map pin.
4. Admin approves / rejects / suspends with a reason; every admin action goes to an audit log.
Labs follow the same pattern.

### Safety
- A red-flag symptom checklist runs **before every booking** and **before the AI**. Red flags show "go to a hospital / call 108" and block booking. The list is a placeholder until a real doctor validates it.
- Doctors have a one-click "refer to hospital" action.
- Ratings only after a completed appointment; ratings cover behaviour, wait time, explanation, fee fairness (not "was I cured").
- Serious complaints go privately to admins, not public reviews.

### AI rules (India's Telemedicine Practice Guidelines 2020: AI may not counsel or prescribe)
The AI may: understand symptoms (Hindi/English), suggest a doctor **type**, map requests to tests from our catalog, compare nearby verified labs.
The AI must never: diagnose, name or suggest medicines, say "this doctor is best for your disease", or invent providers.
Flow for `/api/ai/assist`:
1. Red-flag rules in code first → emergency response, AI not called.
2. LLM with strict system prompt returns JSON only: `{ "doctorType": "...", "tests": ["..."], "message": "..." }`
3. Backend validates `doctorType` against an allowed list and tests against our catalog.
4. Backend queries MongoDB for real verified doctors/labs.
5. Backend adds a "not medical advice" disclaimer.
6. API key only on the server; route is rate-limited.

### Accessibility (low digital literacy users)
Hindi + English labels, big buttons, little text, AI is optional (plain "nearest verified doctor" / "cheapest lab" buttons work without chat), mobile-first.

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Axios, Context API, Leaflet + OpenStreetMap (react-leaflet) |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt, Multer, Cloudinary, express-validator, helmet, cors, express-rate-limit, dotenv |
| Database | MongoDB Atlas, 2dsphere index + `$near` for nearby search (GeoJSON order is `[longitude, latitude]`) |
| AI | One LLM API with a free or low-cost tier, called only from the backend |
| Hosting | Frontend on Vercel, backend on Render, database on MongoDB Atlas |
| Tools | Git + GitHub (I push), Postman |

### Folder structure
```
fikrnot-health/
├── client/        # React app (Vite)
├── server/        # Express API
├── .gitignore
└── CLAUDE.md
```

### Backend environment variables
`PORT`, `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `AI_API_KEY`, `CLIENT_URL`

### Frontend environment variables
`VITE_API_URL`

---

## Data models (MongoDB collections)

| Collection | Key fields |
|---|---|
| User | name, email, passwordHash, role (patient, doctor, lab, admin), phone, preferredLanguage |
| DoctorProfile | user, registrationNumber, stateCouncil, qualification, specialty, fee, languages, gender, timings, aadhaarLast4, documents (masked Aadhaar, selfie), verificationStatus (pending, verified, rejected, suspended), rejectionReason, verifiedAt, reVerifyBy, ratingAvg, ratingCount |
| Clinic | doctor, name, address, location (GeoJSON Point), photos, addressProof |
| Lab | user, name, address, location, registration details, documents, verificationStatus |
| TestCatalog | name (CBC, HbA1c, TSH), category, simple description, aliases (Hindi names) |
| LabTestPrice | lab, test, price, reportTimeHours, homeCollection |
| Appointment | patient, doctor or lab + test, type, date, slot, symptomsNote, status, redFlagChecked, referredToHospital |
| Review | appointment (one review each), patient, doctor, behaviour, waitTime, explanation, feeFairness, comment, doctorReply |
| Complaint | patient, target (doctor or lab), appointment, description, status |
| AuditLog | admin, action, targetType, targetId, reason, timestamp |

---

## 5-day build plan

Each day ends with something working on the live site. If a day slips, shrink Day 5's AI scope, never the deployment.

### Day 1: Setup, login, first deploy
- [ ] Folder structure, `.gitignore`, Vite React client, Express server
- [ ] MongoDB Atlas connection, env variables, helmet + cors
- [ ] All Mongoose models
- [ ] Signup, login, JWT check, role check middleware
- [ ] Client: Tailwind, routes, `AuthContext`, login + signup pages, shared Axios client
- [ ] Deploy server on Render and client on Vercel (I push to GitHub first)
- Done when: login works on the live site.

### Day 2: Doctor onboarding + admin verification
- [ ] Multi-step doctor application form
- [ ] Uploads (masked Aadhaar, selfie, clinic photos, address proof) to Cloudinary via Multer
- [ ] Map pin picker for clinic location (Leaflet)
- [ ] Admin dashboard: pending list, document viewer, NMC register link, approve/reject/suspend with reason
- [ ] Audit log for every admin action
- [ ] Doctor status page + "Verified" badge
- Done when: a doctor applies and an admin approves them.

### Day 3: Patient search, booking, safety
- [ ] Nearby doctor search API (`$near`) with filters (fee, specialty, language, gender)
- [ ] Map + list view; doctor profile showing what was verified
- [ ] Red-flag checklist before booking
- [ ] Booking API + screens with status (requested → accepted → completed / cancelled)
- [ ] Doctor dashboard: accept, complete, cancel, refer to hospital
- Done when: a patient finds and books a doctor, and the doctor accepts.

### Day 4: Labs, ratings, complaints
- [ ] Lab application + admin verification
- [ ] Seed test catalog; labs add their prices
- [ ] Test search → nearby labs by price and distance; lab booking
- [ ] Reviews only after completed appointment; doctor reply; rating average
- [ ] Complaint form + admin complaints page
- Done when: a patient compares labs and rates a doctor.

### Day 5: AI assistant, polish, final deploy
- [ ] `/api/ai/assist` (red-flag rules → AI → JSON validation → DB lookup)
- [ ] Chat screen with disclaimer
- [ ] Hindi + English labels on key screens; check on a phone
- [ ] Seed demo data clearly marked "Demo"
- [ ] Final deploy, test every flow on the live site
- [ ] README: problem, features, safety design, screenshots, tech stack, future scope
- Done when: the full flow works on the live link.

### Nice-to-have if time allows
- QR poster for each verified clinic (scan to see verification + book)
- Book for a family member
- Voice input (browser Web Speech API)

### Future scope (not in MVP)
Real Aadhaar offline e-KYC, automatic NMC registry API check, SMS OTP, online payments, Hindi voice, doctor home visits (with SOS + live location), medical store directory, ambulance network, WhatsApp / missed-call booking.
