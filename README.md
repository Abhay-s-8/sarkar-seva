# 🏛️ Sarkar Seva · सरकार सेवा
### Government Form Language Barrier Tool

Scan any government form with your camera or upload a photo — translate it between Marathi, Hindi, English, and 7 other Indian languages — fill fields — download as PDF.

---

## 📁 Project Structure

```
sarkar-seva/
├── backend/
│   ├── server.js       ← Express API server
│   └── package.json
├── frontend/
│   └── public/
│       └── index.html  ← Complete frontend (single file)
└── README.md
```

---

## 🔑 Step 1 — Get Your Anthropic API Key

1. Go to **https://console.anthropic.com** and sign up (free)
2. Click **"API Keys"** in the left sidebar
3. Click **"Create Key"** → copy the key (starts with `sk-ant-…`)
4. New accounts get **free credits** — no credit card needed to start

---

## 🚀 Step 2 — Run the Backend

### Requirements
- **Node.js** v18 or later → https://nodejs.org

### Install & Start

```bash
cd sarkar-seva/backend
npm install
node server.js
```

You should see:
```
✅  Sarkar Seva server running → http://localhost:3001
```

---

## 🌐 Step 3 — Open the Website

Open your browser and go to:
```
http://localhost:3001
```

The server automatically serves the frontend from `frontend/public/index.html`.

---

## 📱 How to Use

1. **Paste your API key** in the field at the top right
2. **Select languages** — e.g., Marathi → English
3. **Upload a form** (photo/PDF) or **scan with camera**
4. Wait for AI to **extract + translate** the form
5. **Fill in your details** in the translated fields
6. Click **Download PDF** — opens a printable page

---

## 🌍 Supported Languages

| Language | Script |
|----------|--------|
| Marathi  | मराठी  |
| Hindi    | हिंदी  |
| English  | English |
| Kannada  | ಕನ್ನಡ  |
| Tamil    | தமிழ்  |
| Telugu   | తెలుగు  |
| Gujarati | ગુજરાતી |
| Bengali  | বাংলা  |
| Punjabi  | ਪੰਜਾਬੀ |
| Odia     | ଓଡ଼ିଆ  |

---

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/extract` | Extract text from uploaded image |
| POST | `/api/translate` | Translate extracted text |
| POST | `/api/fields` | Detect fillable form fields |
| POST | `/api/generate-pdf` | Generate printable HTML/PDF |

All endpoints require `x-api-key` header with your Anthropic API key.

---

## 🛠 Environment Variables (Optional)

Create a `.env` file in the `backend/` folder:

```
PORT=3001
```

---

## 🏗 Deploy to Production

### Option A — Railway / Render
1. Push to GitHub
2. Connect to Railway or Render
3. Set root directory to `backend/`
4. Add env var: `PORT=3001`

### Option B — VPS (Ubuntu)
```bash
cd backend
npm install --production
# Install PM2 for process management
npm install -g pm2
pm2 start server.js --name "sarkar-seva"
pm2 save
```

---

## 📦 Tech Stack

- **Frontend**: Vanilla HTML/CSS/JS (no build step needed)
- **Backend**: Node.js + Express
- **AI**: Anthropic Claude (claude-opus-4-5) for OCR + Translation
- **PDF**: Browser print dialog (HTML → PDF)

---

## 🤝 Use Cases

- Ration card applications
- Land record queries
- Income / caste certificates
- Maharashtra 7/12 Utara forms
- Voter ID / Aadhaar forms
- Revenue department forms

---

*Built for rural India · ग्रामीण भारतासाठी बनवलेले*
