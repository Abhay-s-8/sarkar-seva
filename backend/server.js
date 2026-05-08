require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const OpenAI = require("openai");
const path = require("path");

const app = express();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.use(cors());
app.use(express.json({ limit: "15mb" }));

// Serve frontend
app.use(express.static(path.join(__dirname, "../frontend/public")));

// ─────────────────────────────────────────────────────────────
// OpenRouter Client
// ─────────────────────────────────────────────────────────────

const getClient = (apiKey) => {
  return new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "http://localhost:3001",
      "X-Title": "Sarkar Seva",
    },
  });
};

const MODEL = "google/gemini-2.5-flash";

// ─────────────────────────────────────────────────────────────
// Extract Text From Image
// ─────────────────────────────────────────────────────────────

app.post("/api/extract", upload.single("image"), async (req, res) => {
  try {
    const apiKey =
      req.headers["x-api-key"] || process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return res.status(401).json({
        error: "OpenRouter API key required",
      });
    }

    const client = getClient(apiKey);

    const srcLang = req.body.srcLang || "Marathi";

    let imageData;
    let mediaType;

    if (req.file) {
      imageData = req.file.buffer.toString("base64");
      mediaType = req.file.mimetype;
    } else if (req.body.imageBase64) {
      const parts = req.body.imageBase64.split(",");
      imageData = parts[1] || parts[0];
      mediaType = "image/jpeg";
    } else {
      return res.status(400).json({
        error: "No image provided",
      });
    }

    const response = await client.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `This is a government form image. The form language is primarily ${srcLang}.

Extract ALL text from this form exactly as it appears.

Preserve:
- All field labels and their values
- Section headings
- Instructions
- Checkboxes (mark as [✓] or [ ])
- Tables structure using | separators
- Form title and number

Output only the extracted text.
Keep original language.`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mediaType};base64,${imageData}`,
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
    });

    const extracted = response.choices[0].message.content;

    res.json({
      success: true,
      text: extracted,
    });
  } catch (err) {
    console.error("Extract error:", err);

    res.status(500).json({
      error: err.message,
    });
  }
});

// ─────────────────────────────────────────────────────────────
// Translate Text
// ─────────────────────────────────────────────────────────────

app.post("/api/translate", async (req, res) => {
  try {
    const apiKey =
      req.headers["x-api-key"] || process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return res.status(401).json({
        error: "OpenRouter API key required",
      });
    }

    const client = getClient(apiKey);

    const { text, srcLang, tgtLang } = req.body;

    if (!text) {
      return res.status(400).json({
        error: "No text provided",
      });
    }

    const response = await client.chat.completions.create({
      model: MODEL,

      messages: [
        {
          role: "system",
          content: `You are an expert government document translator specializing in Indian regional languages.

Translate with 100% accuracy.

Preserve:
- Form structure
- Field labels
- Tables
- Official terminology
- Form numbers`,
        },
        {
          role: "user",
          content: `Translate the following government form content from ${srcLang} to ${tgtLang}.

Rules:
- Translate all text
- Keep numbers unchanged
- Preserve table structure
- Preserve [✓] and [ ]
- Output ONLY translated text

Form content:
${text}`,
        },
      ],

      max_tokens: 2000,
    });

    const translated = response.choices[0].message.content;

    res.json({
      success: true,
      text: translated,
    });
  } catch (err) {
    console.error("Translate error:", err);

    res.status(500).json({
      error: err.message,
    });
  }
});

// ─────────────────────────────────────────────────────────────
// Extract Fields
// ─────────────────────────────────────────────────────────────

app.post("/api/fields", async (req, res) => {
  try {
    const apiKey =
      req.headers["x-api-key"] || process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return res.status(401).json({
        error: "OpenRouter API key required",
      });
    }

    const client = getClient(apiKey);

    const { text, lang } = req.body;

    const response = await client.chat.completions.create({
      model: MODEL,

      messages: [
        {
          role: "user",
          content: `Analyze this government form and extract all fillable fields.

Return ONLY valid JSON array.

Each object must contain:
- label
- type
- placeholder
- required

Allowed types:
text
date
number
textarea
select

Maximum 14 fields.

Form text:
${text.substring(0, 1500)}`,
        },
      ],

      max_tokens: 1000,
    });

    const raw = response.choices[0].message.content;

    const cleaned = raw.replace(/```json|```/g, "").trim();

    let fields = [];

    try {
      fields = JSON.parse(cleaned);
    } catch (e) {
      console.log("JSON parse failed");
    }

    res.json({
      success: true,
      fields,
    });
  } catch (err) {
    console.error("Fields error:", err);

    res.json({
      success: true,
      fields: [],
    });
  }
});

// ─────────────────────────────────────────────────────────────
// Generate Printable HTML PDF
// ─────────────────────────────────────────────────────────────

app.post("/api/generate-pdf", async (req, res) => {
  try {
    const {
      translatedText,
      fields,
      fieldValues,
      formTitle,
      tgtLang,
    } = req.body;

    const date = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const filledFields = (fields || [])
      .map(
        (f) => `
<tr>
  <td class="label">${f.label}</td>
  <td class="value">
    ${
      fieldValues?.[f.label] ||
      "<span class='empty'>__________________</span>"
    }
  </td>
</tr>
`
      )
      .join("");

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>

<meta charset="UTF-8">

<title>${formTitle || "Government Form"}</title>

<style>

@import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600&family=Noto+Sans+Devanagari:wght@400;600&display=swap');

*{
  margin:0;
  padding:0;
  box-sizing:border-box;
}

body{
  font-family:'Noto Sans','Noto Sans Devanagari',sans-serif;
  font-size:13px;
  color:#1a1a1a;
  background:white;
  padding:30px;
}

.header{
  text-align:center;
  border-bottom:3px double #1a3c6e;
  padding-bottom:16px;
  margin-bottom:20px;
}

.gov-logo{
  font-size:28px;
  margin-bottom:6px;
}

.gov-title{
  font-size:11px;
  color:#555;
  letter-spacing:2px;
  text-transform:uppercase;
  margin-bottom:8px;
}

h1{
  font-size:18px;
  font-weight:600;
  color:#1a3c6e;
}

.meta{
  font-size:11px;
  color:#666;
  margin-top:6px;
}

.section{
  margin-bottom:20px;
}

.section-title{
  background:#1a3c6e;
  color:white;
  padding:8px 12px;
  font-size:12px;
  font-weight:600;
}

table{
  width:100%;
  border-collapse:collapse;
}

td{
  border:1px solid #ccc;
  padding:8px 12px;
}

td.label{
  width:40%;
  background:#f4f6fa;
  font-weight:600;
}

.empty{
  color:#bbb;
}

.signature-box{
  border:1px solid #999;
  width:180px;
  height:60px;
  margin-top:20px;
  padding:6px;
  font-size:10px;
}

.translated-section{
  margin-top:24px;
  border:1px solid #ddd;
  background:#fafafa;
  padding:16px;
}

.translated-section h2{
  margin-bottom:12px;
  color:#1a3c6e;
}

.translated-section pre{
  white-space:pre-wrap;
  line-height:1.7;
}

.footer{
  margin-top:30px;
  border-top:1px solid #ccc;
  padding-top:10px;
  display:flex;
  justify-content:space-between;
  font-size:11px;
  color:#888;
}

@media print{
  body{
    padding:10px;
  }
}

</style>
</head>

<body>

<div class="header">
  <div class="gov-logo">🏛️</div>

  <div class="gov-title">
    Government of Maharashtra · सरकार सेवा
  </div>

  <h1>${formTitle || "Government Form"}</h1>

  <div class="meta">
    Language: ${tgtLang}
    |
    Generated: ${date}
    |
    Sarkar Seva Translation Portal
  </div>
</div>

${
  filledFields
    ? `
<div class="section">

<div class="section-title">
APPLICANT DETAILS / अर्जदाराची माहिती
</div>

<table>
${filledFields}
</table>

</div>
`
    : ""
}

<div class="signature-box">
Applicant Signature<br>
अर्जदाराची स्वाक्षरी
</div>

<div class="translated-section">

<h2>Full Translated Form Content</h2>

<pre>${translatedText || ""}</pre>

</div>

<div class="footer">
  <span>Generated by Sarkar Seva</span>
  <span>Reference Copy Only</span>
</div>

<script>
window.onload = () => window.print();
</script>

</body>
</html>
`;

    res.json({
      success: true,
      html,
    });
  } catch (err) {
    console.error("PDF error:", err);

    res.status(500).json({
      error: err.message,
    });
  }
});

// ─────────────────────────────────────────────────────────────
// Frontend Catch-All
// ─────────────────────────────────────────────────────────────

app.get("*", (req, res) => {
  res.sendFile(
    path.join(__dirname, "../frontend/public/index.html")
  );
});

// ─────────────────────────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`✅ Sarkar Seva running → http://localhost:${PORT}`);
});