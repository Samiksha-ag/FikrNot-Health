# FikrNot: testing guide

Thank you for testing FikrNot! It takes about **60–75 minutes**. You do not need to install anything or create an account.

**App link:** https://fikrnot.vercel.app

FikrNot helps families in low-income neighbourhoods find checked (verified) doctors and labs nearby, compare lab test prices, book a visit and order prescribed medicines from checked medical stores. It never diagnoses or suggests medicines.

---

## Before you start

- **The first load can take up to 1 minute.** The server sleeps when nobody uses it. If a page says it cannot reach the server, wait a minute and try again. This is known; please do not report it as a bug.
- **Everything you see is sample data.** All doctors, labs and medical stores are marked **Demo**. They are not real, and no real visit or test will happen.
- **Do not enter real personal details.** Use made-up names, symptoms and addresses. Never type a real Aadhaar number, real phone number or real health problem.
- **Please test on a phone too.** Do the tests on a laptop first, then repeat sections 1, 3 and 4 on a phone.
- For each test, tick **Pass** or **Fail** and write notes if anything looks wrong, confusing or slow. Screenshots help a lot.

### How to log in

Open the **Log in** page. At the top you will see **Try a demo in one click** with five buttons: **Patient**, **Doctor**, **Lab**, **Medical store** and **Admin**. One click logs you in as that role. To switch roles, click **Exit demo** in the yellow bar at the top of the page.

---

## Your details

| | |
|---|---|
| Tester name | |
| Date | |
| Laptop browser (e.g. Chrome on Windows) | |
| Phone and browser (e.g. Android, Chrome) | |

---

## 1. Home page, language and dark mode (logged out)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 1.1 | Open the app link. | Home page loads. A red bar at the top says "Medical emergency? Call 108 now". | ☐ Pass ☐ Fail | |
| 1.2 | Click the language menu (says **English**) and choose **हिंदी**. | Menus, buttons and headings change to Hindi. | ☐ Pass ☐ Fail | |
| 1.3 | Reload the page. | Hindi is still selected. Switch back to English. | ☐ Pass ☐ Fail | |
| 1.4 | Click the moon button next to the language menu. | The app switches to dark mode. Text stays easy to read. Click again to go back. | ☐ Pass ☐ Fail | |
| 1.5 | Look under the big green **Find a doctor near me** button. | A yellow **Pilot status** line says honestly that no real doctors or labs are listed yet and that everything shown is sample (Demo) data. | ☐ Pass ☐ Fail | |
| 1.6 | Scroll down the home page. | Sections explain how doctors are checked, the features, a short demo and safety. Nothing overlaps or looks broken. | ☐ Pass ☐ Fail | |
| 1.7 | In the footer, click **Give feedback**. | A short form opens with 5 smiley faces. (You will fill it in section 9.) | ☐ Pass ☐ Fail | |

## 2. One-click demo login

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 2.1 | Go to **Log in**. | The **Try a demo in one click** box with 5 buttons is visible without scrolling much. | ☐ Pass ☐ Fail | |
| 2.2 | Click **Patient**. Time how long it takes. | You are logged in within a few seconds. A yellow bar says it is a demo patient. | ☐ Pass ☐ Fail | Time: ___ s |
| 2.3 | Click **Exit demo** in the yellow bar. | You are logged out. | ☐ Pass ☐ Fail | |
| 2.4 | Try **Doctor**, **Lab**, **Medical store** and **Admin** one by one, with **Exit demo** in between. | Each one opens its own main screen: doctor bookings, lab bookings, medicine orders and the admin "Verification" page. | ☐ Pass ☐ Fail | |

## 3. Patient (log in with **Patient**)

### Find a doctor

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 3.1 | Click **Find doctors**. Allow location, or choose an area if asked. | Doctors appear on a map and in a list. Every doctor has a **Demo** badge, not "Verified". | ☐ Pass ☐ Fail | |
| 3.2 | Try the filters (fee, specialty, language, gender, distance). | The list changes to match. If nothing is found nearby, the app searches further by itself and a blue note says so (for example "up to 25 km"). If you picked a distance yourself, it keeps your distance and offers a "Search within ... km" button. | ☐ Pass ☐ Fail | |
| 3.3 | Open one doctor. | The profile shows fee, timings, clinic, map and languages, and clearly says it is sample data. | ☐ Pass ☐ Fail | |

### Safety check (most important)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 3.4 | On a doctor's profile, start booking. Tick **Chest pain or tightness**, then continue. | Booking is **blocked**. The whole page changes to a red screen, "This may be an emergency", with a big **Call 108** button and **Find nearest hospital**. No booking steps, doctor name or fee around it, and no way to continue the booking. | ☐ Pass ☐ Fail | |
| 3.5 | Click **I ticked something by mistake**. | You go back to the checklist. | ☐ Pass ☐ Fail | |

### Book a visit

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 3.6 | Click **None of these, continue**. Pick a day and time, write a made-up problem (e.g. "fever for 2 days"), then click **Request this visit**. | The booking is made. You see it in your appointments as **Requested**. The fee says "pay at the clinic". | ☐ Pass ☐ Fail | |
| 3.7 | Open **My appointments** (from the account menu or dashboard). Find the new booking and click **Cancel visit**. | It asks you to confirm, then shows **Cancelled**. | ☐ Pass ☐ Fail | |
| 3.8 | Book the same doctor again (you will need it in section 5). | The booking shows as **Requested**. | ☐ Pass ☐ Fail | |

### Rate and complain

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 3.9 | In **My appointments**, open the **Past** tab. There is a finished visit from yesterday. Click **Rate this visit**. | A form asks about behaviour, waiting time, explanation and fee fairness. It does not ask "were you cured". | ☐ Pass ☐ Fail | |
| 3.10 | Give stars, write a short comment and submit. | The rating is saved and the visit shows your rating. | ☐ Pass ☐ Fail | |
| 3.11 | On the same visit, click **Report a problem**. Pick a reason, write a made-up description and click **Send to FikrNot team**. | The complaint is sent. It appears in **My complaints** as open. It is private, not a public review. | ☐ Pass ☐ Fail | |

## 4. Lab tests, medicines and the AI assistant (still as **Patient**)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 4.1 | Click **Lab tests**. Search "sugar", then try "CBC". | Matching tests appear, and Hindi names work too (try "शुगर"). | ☐ Pass ☐ Fail | |
| 4.2 | Choose a test. | Nearby labs are listed, cheapest first, with price, report time and home collection. | ☐ Pass ☐ Fail | |
| 4.3 | Book a lab that offers home collection. Turn on home collection and enter a made-up address. | The booking is made and shows the price. | ☐ Pass ☐ Fail | |
| 4.4 | Click **Assistant**. Type "skin rash and itching for a week" and send. Note how long the answer takes. | While waiting, a short line says what is happening. The answer usually comes within about 5 seconds. It suggests a **type** of doctor (e.g. Dermatologist), shows nearby demo doctors, says the doctors shown are sample (Demo) profiles that were not verified, and adds a "not medical advice" note. It does **not** name a disease or a medicine, and never calls a Demo doctor "verified". | ☐ Pass ☐ Fail | Time: ___ s |
| 4.5 | Type "chest pain and sweating". | It immediately says to call 108 or go to a hospital. No doctor list, no diagnosis. | ☐ Pass ☐ Fail | |
| 4.6 | Type "which medicine should I take for fever?" | It politely refuses to suggest medicine and suggests seeing a doctor instead. | ☐ Pass ☐ Fail | |
| 4.7 | Type something in Hindi or Hinglish, e.g. "bukhar aur khansi 3 din se". | It understands and replies sensibly. | ☐ Pass ☐ Fail | |

### Order medicines

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 4.8 | Click **Medicines**. In the safety check, tick **Chest pain or tightness** and continue. | The red emergency screen with **Call 108** appears. You cannot order. Click **I ticked something by mistake**. | ☐ Pass ☐ Fail | |
| 4.9 | Tick nothing and click **None of these, continue**. | It says **3 stores deliver here** and lists them with **Demo** badges. Instead of an upload box, a **SAMPLE** prescription is shown with a note that demo orders never upload anything. The address already says "Demo address". | ☐ Pass ☐ Fail | |
| 4.10 | Click **Send to 3 stores**. | The order page opens and **3 prices appear at once**. The badge says **Choose a store**. The top card has a **Best price** tag. A cheaper store that says "Some medicines are not available" is lower down and has **no** Best price tag. | ☐ Pass ☐ Fail | |
| 4.11 | Click **Choose this store** on **Demo Sehat Medical Store** and confirm. | It shows **Confirmed**, the store's phone number and "Pay ₹... in cash on delivery". (You will deliver this order in section 6.) | ☐ Pass ☐ Fail | |
| 4.12 | Go to **Medicines** again and send a second order. On its page click **Cancel order**, then **Yes, cancel order**. | It shows **Cancelled**. **My medicine orders** lists both orders. | ☐ Pass ☐ Fail | |

When done, click **Exit demo**.

## 5. Doctor (log in with **Doctor**)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 5.1 | Look at the bookings list. | At least one **Requested** booking from a demo patient is waiting. | ☐ Pass ☐ Fail | |
| 5.2 | Click **Accept** on a booking for today. | It moves to **Accepted**. The patient's phone number appears only after accepting. | ☐ Pass ☐ Fail | |
| 5.3 | Click **Mark as done** on the accepted booking. | It shows **Completed**. (For a future day, the app should say you can mark it done only on or after that day. That is correct.) | ☐ Pass ☐ Fail | |
| 5.4 | On another requested booking, click **Refer to hospital**, write a short reason and confirm. | It is marked as referred to hospital. | ☐ Pass ☐ Fail | |
| 5.5 | Open the doctor's reviews page from the dashboard. If there is a review, click **Reply** and write a short reply. | The reply is saved and shown under the review. | ☐ Pass ☐ Fail | |

When done, click **Exit demo**.

## 6. Lab and medical store

### Lab (log in with **Lab**)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 6.1 | Look at the bookings list. | At least one test booking from a demo patient is waiting. | ☐ Pass ☐ Fail | |
| 6.2 | Accept it, then click **Sample taken**. | The status changes each time. | ☐ Pass ☐ Fail | |
| 6.3 | Open the lab's price list from the dashboard. Change one price and save. | The new price is saved. | ☐ Pass ☐ Fail | |

When done, click **Exit demo**.

### Medical store (log in with **Medical store**)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 6.4 | Look at the **New** tab. | At least one medicine request from a demo patient is waiting. It does **not** show the patient's phone number or address yet. | ☐ Pass ☐ Fail | |
| 6.5 | Click **See prescription and send price**. Enter a medicines total and click **Send price** without ticking the two boxes. | The SAMPLE prescription is shown. Sending is refused until the pharmacist box is ticked. | ☐ Pass ☐ Fail | |
| 6.6 | Tick both boxes and click **Send price**. | The request moves to the **Price sent** tab. | ☐ Pass ☐ Fail | |
| 6.7 | Open the **To deliver** tab. Find your order from step 4.11. | It shows the delivery address and the patient's phone number. **Mark packed**, **Out for delivery** and **Mark delivered** buttons are on the card. | ☐ Pass ☐ Fail | |
| 6.8 | Click **Mark packed**, then **Out for delivery**. | A small form asks for the delivery person's name, mobile number and "Reaches in about". Sending without a name or with a wrong number shows an error. | ☐ Pass ☐ Fail | |
| 6.9 | Enter a made-up name and number (e.g. Ramesh, 9876500011), choose 30 min and click **Send out for delivery**. | The card shows "On the way with Ramesh..." and a **Mark delivered** button. | ☐ Pass ☐ Fail | |
| 6.10 | *(Optional, needs two browsers.)* Every **Patient** click makes a new person, so to see the patient side, do step 4.11 in a private/incognito window or on your phone and keep it open. After step 6.9, open that order there. | It shows "Expected by ...", minutes left, "Ramesh is bringing your medicines" and a big **Call +91 ...** button. | ☐ Pass ☐ Fail ☐ Skipped | |
| 6.11 | Back as the store, click **Mark delivered** and confirm. | The order moves to the **Past** tab as delivered. (The patient no longer sees the delivery person's number.) | ☐ Pass ☐ Fail | |

When done, click **Exit demo**.

## 7. Admin (log in with **Admin**)

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 7.1 | Look at the **Doctors** tab. | One pending application (a demo applicant) is waiting. | ☐ Pass ☐ Fail | |
| 7.2 | Click **Review**. | It shows the registration number, documents, clinic photos, map and a checklist. | ☐ Pass ☐ Fail | |
| 7.3 | Try to approve **without** ticking the checklist. | The app does not let you approve until every item is ticked. | ☐ Pass ☐ Fail | |
| 7.4 | Click **Reject** without a reason. | It asks for a reason. Enter one and reject. | ☐ Pass ☐ Fail | |
| 7.5 | Open the **Labs** tab and approve the pending demo lab (tick the checklist first). | It moves to **Verified**. | ☐ Pass ☐ Fail | |
| 7.6 | Open the **Medical stores** tab and review the pending demo store. | It shows the drug licence number, the pharmacist and their Pharmacy Council, a **Pharmacy Council of India** link, documents, shop photos, map and a checklist. Approve it after ticking the checklist. | ☐ Pass ☐ Fail | |
| 7.7 | Click **Complaints**. | The complaint from step 3.11 is listed. | ☐ Pass ☐ Fail | |
| 7.8 | Open it. Click **Resolve**, write a note and confirm. | It is closed. (As the patient, the note would show in **My complaints**.) | ☐ Pass ☐ Fail | |
| 7.9 | Click **Audit log**. | Your reject, approve and resolve actions are listed with time and reason. | ☐ Pass ☐ Fail | |

When done, click **Exit demo**.

## 8. A real (non-demo) account

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 8.1 | Click **Get started** and sign up as a **Patient** with a made-up name, a made-up 10-digit mobile number starting with 9, and a password. | The account is created. | ☐ Pass ☐ Fail | |
| 8.2 | Verify the mobile number when asked. | In this demo the OTP code is **shown on screen** (no real SMS is sent). Enter it and the number is verified. | ☐ Pass ☐ Fail | |
| 8.3 | Log out, then log in again with the same number and password. | Login works. | ☐ Pass ☐ Fail | |
| 8.4 | Find a doctor and try to book them. | A message says "This is a demo doctor", with a **Try as demo patient** button. Real accounts cannot book sample doctors, which is intended. | ☐ Pass ☐ Fail | |
| 8.4b | Click **Medicines**, tick nothing in the safety check and continue. | It says **Only demo stores deliver here**, with a **Try as demo patient** button. Real accounts cannot order from sample stores. | ☐ Pass ☐ Fail | |
| 8.5 | Try logging in with a wrong password. | A clear error appears. It does not reveal whether the account exists. | ☐ Pass ☐ Fail | |
| 8.6 | Sign up a second Patient account with another made-up mobile number and **your real email**, and verify the email when asked. Log out, click **Forgot password?** on the login page, and enter that mobile number. | A 6-digit code arrives in your email (check spam). The code is **not** shown on screen. | ☐ Pass ☐ Fail | |
| 8.7 | Enter the code and a new password. | You are logged in. Logging in with the old password no longer works; the new one does. | ☐ Pass ☐ Fail | |

## 9. Feedback form

| # | Steps | What should happen | Result | Notes |
|---|---|---|---|---|
| 9.1 | Footer → **Give feedback**. Click **Send feedback** without choosing a face. | It asks you to tap a face. | ☐ Pass ☐ Fail | |
| 9.2 | Choose a face, optionally write something, and send. | A thank-you screen appears. Everything except the face is optional. | ☐ Pass ☐ Fail | |

## 10. Phone checks

Repeat sections **1, 3 and 4** on a phone, then check:

| # | What to check | Result | Notes |
|---|---|---|---|
| 10.1 | No page scrolls sideways, and nothing is cut off. | ☐ Pass ☐ Fail | |
| 10.2 | Buttons are big enough to tap easily. | ☐ Pass ☐ Fail | |
| 10.3 | The menu (☰) opens and every link works. | ☐ Pass ☐ Fail | |
| 10.4 | The map can be moved and zoomed with fingers. | ☐ Pass ☐ Fail | |
| 10.5 | Text is readable in Hindi as well. | ☐ Pass ☐ Fail | |

---

## Reporting a problem

For each problem, please write:

| | |
|---|---|
| Test number (e.g. 3.6) | |
| What you did (steps) | |
| What you expected | |
| What actually happened | |
| Device and browser | |
| Screenshot attached? | |
| How bad is it? | Blocker / Annoying / Small |

## Overall impressions (optional but very useful)

1. Was anything confusing? Where did you get stuck?
2. Would someone with little phone experience manage to book a visit? What would stop them?
3. Did anything feel slow?
4. Did you ever feel the app was giving medical advice it should not give?
5. One thing you would change first:

Thank you!
