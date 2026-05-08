


  const API_BASE = window.location.hostname === 'localhost'
    ? 'http://localhost:3001'
    : '';

  let capturedB64 = null;
  let capturedMime = 'image/jpeg';
  let extractedText = '';
  let translatedText = '';
  let formFields = [];
  let cameraStream = null;

  // ─────────────────────────────────────────────────────────────
  // OPENROUTER API KEY
  // ─────────────────────────────────────────────────────────────

  function getApiKey() {
    return document.getElementById('apiKeyInput').value.trim();
  }

  function onApiKeyChange() {
    const key = getApiKey();

    const dot = document.getElementById('apiDot');
    const guide = document.getElementById('apiGuide');

    if (key.startsWith('sk-or-') && key.length > 20) {
      dot.className = 'dot-status active';
      guide.style.display = 'none';
    } else {
      dot.className = 'dot-status';
      guide.style.display = '';
    }
  }

  // ─────────────────────────────────────────────────────────────
  // LANGUAGE SWAP
  // ─────────────────────────────────────────────────────────────

  function swapLangs() {
    const s = document.getElementById('srcLang');
    const t = document.getElementById('tgtLang');

    const temp = s.value;
    s.value = t.value;
    t.value = temp;
  }

  // ─────────────────────────────────────────────────────────────
  // DRAG DROP
  // ─────────────────────────────────────────────────────────────

  function dragOver(e) {
    e.preventDefault();
    document.getElementById('dropZone').classList.add('drag-over');
  }

  function dragLeave() {
    document.getElementById('dropZone').classList.remove('drag-over');
  }

  function dropFile(e) {
    e.preventDefault();

    document.getElementById('dropZone')
      .classList.remove('drag-over');

    const file = e.dataTransfer.files[0];

    if (file) loadFile(file);
  }

  function handleFileInput(e) {
    const file = e.target.files[0];

    if (file) loadFile(file);
  }

  function loadFile(file) {
    const reader = new FileReader();

    reader.onload = (ev) => {
      const dataUrl = ev.target.result;

      capturedB64 = dataUrl.split(',')[1];
      capturedMime = file.type || 'image/jpeg';

      showImageAndProcess(dataUrl);
    };

    reader.readAsDataURL(file);
  }

  // ─────────────────────────────────────────────────────────────
  // CAMERA
  // ─────────────────────────────────────────────────────────────

  async function startCamera() {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment'
        }
      });

      document.getElementById('camVideo').srcObject = cameraStream;

      document.getElementById('cameraSection').style.display = 'block';

      document.getElementById('dropZone').style.display = 'none';

    } catch (e) {
      showError('Camera error: ' + e.message);
    }
  }

  function capturePhoto() {
    const video = document.getElementById('camVideo');

    const canvas = document.getElementById('snapCanvas');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext('2d').drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    capturedB64 = dataUrl.split(',')[1];

    capturedMime = 'image/jpeg';

    stopCamera();

    showImageAndProcess(dataUrl);
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }

    document.getElementById('cameraSection').style.display = 'none';

    document.getElementById('dropZone').style.display = '';
  }

  // ─────────────────────────────────────────────────────────────
  // PROCESS FLOW
  // ─────────────────────────────────────────────────────────────

  function showImageAndProcess(dataUrl) {

    if (!getApiKey()) {
      showError('Please enter your OpenRouter API key.');
      return;
    }

    hideError();

    document.getElementById('resultSection').style.display = 'block';

    document.getElementById('imgPreview').src = dataUrl;

    document.getElementById('imgPreview').style.display = 'block';

    document.getElementById('srcBadge').textContent =
      document.getElementById('srcLang').value;

    document.getElementById('tgtBadge').textContent =
      document.getElementById('tgtLang').value;

    setProgress(1);

    setStatus('processing', 'Extracting text from image...');

    runExtract();
  }

  // ─────────────────────────────────────────────────────────────
  // EXTRACT
  // ─────────────────────────────────────────────────────────────

  async function runExtract() {

    setExtractPane(`
      <div class="pane-loader">
        <div class="spinner"></div>
        <p>Reading form...</p>
      </div>
    `);

    try {

      const response = await fetch(`${API_BASE}/api/extract`, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'x-api-key': getApiKey()
        },

        body: JSON.stringify({
          imageBase64:
            'data:' + capturedMime + ';base64,' + capturedB64,

          srcLang:
            document.getElementById('srcLang').value
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error);
      }

      extractedText = data.text;

      setExtractPane(`
        <div style="white-space:pre-wrap">
          ${escHtml(extractedText)}
        </div>
      `);

      setProgress(2);

      setStatus(
        'processing',
        'Translating form...'
      );

      runTranslate();

    } catch (e) {

      setStatus('error', 'Extraction failed');

      showError(e.message);

      setExtractPane(`
        <div style="color:red">
          ${escHtml(e.message)}
        </div>
      `);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // TRANSLATE
  // ─────────────────────────────────────────────────────────────

  async function runTranslate() {

    setTranslatePane(`
      <div class="pane-loader">
        <div class="spinner"></div>
        <p>Translating...</p>
      </div>
    `);

    try {

      const response = await fetch(`${API_BASE}/api/translate`, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'x-api-key': getApiKey()
        },

        body: JSON.stringify({
          text: extractedText,

          srcLang:
            document.getElementById('srcLang').value,

          tgtLang:
            document.getElementById('tgtLang').value
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error);
      }

      translatedText = data.text;

      setTranslatePane(`
        <div style="white-space:pre-wrap">
          ${escHtml(translatedText)}
        </div>
      `);

      setProgress(3);

      setStatus(
        'processing',
        'Detecting fields...'
      );

      runFields();

    } catch (e) {

      setStatus('error', 'Translation failed');

      showError(e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // FIELDS
  // ─────────────────────────────────────────────────────────────

  async function runFields() {

    setFieldsPane(`
      <div class="pane-loader">
        <div class="spinner"></div>
        <p>Detecting form fields...</p>
      </div>
    `);

    try {

      const response = await fetch(`${API_BASE}/api/fields`, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'x-api-key': getApiKey()
        },

        body: JSON.stringify({
          text: translatedText,

          lang:
            document.getElementById('tgtLang').value
        })
      });

      const data = await response.json();

      formFields = data.fields || [];

      buildFieldForm();

      setProgress(4);

      setStatus(
        'done',
        'Translation complete!'
      );

    } catch (e) {

      formFields = [];

      buildFieldForm();

      setStatus(
        'done',
        'Done'
      );
    }
  }

  // ─────────────────────────────────────────────────────────────
  // RETRANSLATE
  // ─────────────────────────────────────────────────────────────

  function retranslate() {

    if (!capturedB64) return;

    showImageAndProcess(
      document.getElementById('imgPreview').src
    );
  }

  // ─────────────────────────────────────────────────────────────
  // UI HELPERS
  // ─────────────────────────────────────────────────────────────

  function setExtractPane(html) {
    document.getElementById('extractedPane').innerHTML = html;
  }

  function setTranslatePane(html) {
    document.getElementById('translatedPane').innerHTML = html;
  }

  function setFieldsPane(html) {
    document.getElementById('formFieldsContainer').innerHTML = html;
  }

  function setStatus(type, text) {
    document.getElementById('statusDot').className =
      'status-dot ' + type;

    document.getElementById('statusText').textContent = text;
  }

  function showError(msg) {
    const box = document.getElementById('errorBox');

    box.textContent = '⚠️ ' + msg;

    box.style.display = 'block';
  }

  function hideError() {
    document.getElementById('errorBox').style.display = 'none';
  }

  function setProgress(step) {

    for (let i = 1; i <= 4; i++) {

      const el = document.getElementById('ps' + i);

      el.className =
        'progress-step' +
        (
          i < step
            ? ' done'
            : i === step
              ? ' active'
              : ''
        );
    }
  }

  function escHtml(str) {

    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function scrollToFill() {
    document.getElementById('fillCard')
      .scrollIntoView({
        behavior: 'smooth'
      });
  }

  function clearFields() {

    document
      .querySelectorAll(
        '#formFieldsContainer input, textarea, select'
      )
      .forEach(el => el.value = '');
  }

  // ─────────────────────────────────────────────────────────────
  // BUILD FORM
  // ─────────────────────────────────────────────────────────────

  function buildFieldForm() {

    let html = `
      <div class="form-grid">
    `;

    if (!formFields.length) {

      html += `
        <p>No fields detected.</p>
      `;

    } else {

      formFields.forEach(field => {

        const longField =
          field.type === 'textarea';

        html += `
          <div class="form-group ${longField ? 'full' : ''}">
            <label>
              ${escHtml(field.label)}
            </label>
        `;

        if (field.type === 'textarea') {

          html += `
            <textarea
              data-label="${escHtml(field.label)}"
              placeholder="${escHtml(field.placeholder || '')}"
            ></textarea>
          `;

        } else if (
          field.type === 'select' &&
          field.options
        ) {

          html += `
            <select data-label="${escHtml(field.label)}">
              <option value="">Select</option>
              ${field.options.map(o =>
                `<option>${escHtml(o)}</option>`
              ).join('')}
            </select>
          `;

        } else {

          html += `
            <input
              type="${field.type || 'text'}"
              data-label="${escHtml(field.label)}"
              placeholder="${escHtml(field.placeholder || '')}"
            />
          `;
        }

        html += `</div>`;
      });
    }

    html += `</div>`;

    setFieldsPane(html);

    document.getElementById('downloadRow')
      .style.display = 'flex';
  }

  // ─────────────────────────────────────────────────────────────
  // DOWNLOAD PDF
  // ─────────────────────────────────────────────────────────────

async function downloadPDF() {

  try {

    const blob = new Blob(
      [translatedText],
      { type: 'text/plain' }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');

    a.href = url;

    a.download = 'translated_form.txt';

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 3000);

  } catch (e) {

    showError(
      'Download failed: ' + e.message
    );
  }
}

function speakTranslation() {

  if (!translatedText) {
    showError('No translated text available.');
    return;
  }

  speechSynthesis.cancel();
let cleanText = translatedText;

  cleanText = cleanText
    .replace(/\|/g, ' ')
    .replace(/\[✓\]/g, 'checked')
    .replace(/\[\s\]/g, 'unchecked')
    .replace(/[_\-#=*~`]+/g, ' ')
    .replace(/[{}[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const utterance =
    new SpeechSynthesisUtterance(cleanText);
  const lang = document.getElementById('tgtLang').value;

  // Language Mapping
  const langMap = {
    English: 'en-IN',
    Hindi: 'hi-IN',
    Marathi: 'mr-IN',
    Tamil: 'ta-IN',
    Telugu: 'te-IN',
    Kannada: 'kn-IN',
    Gujarati: 'gu-IN',
    Bengali: 'bn-IN',
    Punjabi: 'pa-IN',
    Odia: 'or-IN'
  };

  utterance.lang =
    langMap[lang] || 'en-IN';

  utterance.rate = 1;

  utterance.pitch = 1;

  utterance.volume = 1;

  speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  speechSynthesis.cancel();
}