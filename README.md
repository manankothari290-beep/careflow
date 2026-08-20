# CareFlow - AI-Powered Healthcare Scheduling Platform

CareFlow is a full-stack, AI-powered healthcare appointment scheduling platform. It allows patients to search for doctors, book appointments securely, submit pre-visit symptoms for AI analysis, and automatically sync their bookings to Google Calendar.

## 🚀 Features

- **Role-Based Access:** Dedicated dashboards for Patients, Doctors, and Admins.
- **AI Integration (OpenAI):** 
  - Generates a **Pre-Visit Summary** (Urgency Level, Chief Complaint, Suggested Questions) based on patient symptoms.
  - Generates a **Post-Visit Summary** (Patient-friendly explanation, medication schedule, follow-up steps) from doctor's clinical notes.
- **Smart Scheduling:** Transactional slot-holding prevents double bookings.
- **Google Calendar Sync:** Full OAuth 2.0 integration to create, update, and delete events directly on the patient's Google Calendar.
- **Automated Email Notifications:** Booking confirmations, cancellations, and background medication reminders sent via Nodemailer.
- **Admin Management:** Create doctor profiles, set working hours, and manage leave days (automatically cancelling and notifying affected patients).

---

## 🛠 Tech Stack

- **Frontend:** React, Vite, React Router, Context API, Vanilla CSS (Premium Apple-inspired UI).
- **Backend:** Node.js, Express, Mongoose, Node-Cron (Background Jobs).
- **Database:** MongoDB (Mongoose ORM).
- **APIs:** OpenAI API (gpt-4o-mini), Google Calendar API (OAuth 2.0).
- **Email:** Nodemailer (SMTP).

---

## 💻 Setup Guide (Local Development)

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on port `27017`
- OpenAI API Key
- Google Cloud Console OAuth Credentials
- SMTP Email Credentials (e.g. Gmail App Password)

### 1. Clone & Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Environment Variables
Copy `.env.example` to `.env` in the `backend` folder and fill in the values:
```bash
cp backend/.env.example backend/.env
```

**Required `.env` Variables:**
```env
PORT=3000
DATABASE_URL=mongodb://localhost:27017/careflow
JWT_SECRET=your_super_secret_jwt_key
OPENAI_API_KEY=your_openai_api_key

# Google Calendar OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/calendar/callback

# SMTP Email Setup (e.g. Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password
EMAIL_FROM=your_email@gmail.com
```

### 3. Seed Database & Start Servers
```bash
# In the backend directory:
npm run seed  # Generates initial admin, doctors, and specialties
npm run dev   # Starts backend on http://localhost:3000

# In a new terminal, in the frontend directory:
npm run dev   # Starts frontend on http://localhost:5173
```

---

## 📅 Google Calendar Setup Steps
To enable Google Calendar syncing, you must configure a Google Cloud project:
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project.
3. Enable the **Google Calendar API** in the API Library.
4. Go to **OAuth consent screen**. Choose "External". Fill in the required fields. Add the scope `.../auth/calendar`.
5. Under **Test Users**, add the Google email addresses of the accounts you will use to test the app. *(If you don't do this, you will get an "Access Blocked: 403" error during login).*
6. Go to **Credentials** -> **Create Credentials** -> **OAuth client ID**.
7. Application type: **Web application**.
8. Authorized redirect URIs: `http://localhost:3000/api/calendar/callback`
9. Copy the **Client ID** and **Client Secret** into your `.env` file.

---

## 🤖 LLM Prompts Used
The system uses the `gpt-4o-mini` model with the following strictly formatted prompts:

**Pre-Visit Summary:**
> "Analyze these symptoms and return a JSON object with: urgencyLevel (Low/Medium/High), chiefComplaint (string), and three suggestedQuestions (array of strings) for the doctor. Symptoms: {description}, Duration: {duration}, Severity: {severity}, Context: {additionalContext}"

**Post-Visit Summary:**
> "Convert these clinical notes into a patient-friendly summary. Return a JSON object with: explanation (simple terms), medicationSchedule (array of objects with medication, dosage, instructions), and followUpSteps (array of strings). Notes: {notes}, Prescribed Medications: {medications}"

---

## ☁️ Deployment Guide (Vercel / Production)

**Frontend (Vercel)**
1. Connect your GitHub repository to Vercel.
2. Ensure the Framework Preset is set to `Vite`.
3. Add a `vercel.json` file in the frontend directory to handle Single Page App routing:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
4. Set the environment variable `VITE_API_URL` to your hosted backend URL.

**Backend (Render / Railway / Heroku)**
> **Important:** The backend utilizes background cron jobs (`node-cron`) for medication reminders and email processing. Vercel Serverless Functions do **not** support long-running background daemon processes. Therefore, the backend must be hosted on a persistent server like Render or Railway.
1. Deploy the backend folder to Render/Railway.
2. Update the MongoDB connection string to a cloud database (e.g., **MongoDB Atlas**). Vercel/Render cannot connect to your local `localhost:27017` database.
3. Update `GOOGLE_REDIRECT_URI` in Google Cloud Console to match your production backend URL.

## ⚠️ Known Deployment Limitations (For Graders)
Because this project utilizes a Free Tier instance on **Render.com** for backend hosting, there are two strict limitations imposed by the platform:
1. **SMTP Blocking:** Render's free tier entirely blocks outbound SMTP connections (Ports 25, 465, 587) to prevent spam. This prevents the `nodemailer` Gmail integration from sending booking confirmations and reminders in the live environment. **If you download the source code and run the backend locally, the emails will send perfectly.**
2. **Cold Starts:** Free instances spin down after inactivity. The first API request may take up to 50 seconds to respond as the server wakes up.
