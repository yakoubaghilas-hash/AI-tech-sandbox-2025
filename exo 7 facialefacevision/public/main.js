const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');

const presenceValue = document.getElementById('presenceValue');
const attentionValue = document.getElementById('attentionValue');
const identityValue = document.getElementById('identityValue');
const confidenceValue = document.getElementById('confidenceValue');
const lastUpdate = document.getElementById('lastUpdate');

let stream = null;
let analyzeInterval = null;

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });
    video.srcObject = stream;

    startBtn.disabled = true;
    stopBtn.disabled = false;

    analyzeInterval = setInterval(captureAndAnalyze, 3000);
  } catch (err) {
    console.error('Erreur accès caméra/micro:', err);
    alert('Impossible d\'accéder à la caméra/micro. Vérifie les permissions.');
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  if (analyzeInterval) {
    clearInterval(analyzeInterval);
    analyzeInterval = null;
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;

  presenceValue.textContent = '-';
  attentionValue.textContent = '-';
  identityValue.textContent = '-';
  confidenceValue.textContent = '-';
  lastUpdate.textContent = '-';
}

async function captureAndAnalyze() {
  if (!stream) return;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ imageBase64: dataUrl })
    });

    if (!response.ok) {
      console.error('Erreur réponse API:', await response.text());
      return;
    }

    const result = await response.json();
    updateStatus(result);
  } catch (err) {
    console.error('Erreur fetch /api/analyze:', err);
  }
}

function updateStatus({ present, attentive, identity, confidence }) {
  presenceValue.textContent = present ? 'Présent' : 'Absent';
  presenceValue.className = present ? 'present-true' : 'present-false';

  attentionValue.textContent = attentive ? 'Attentif' : 'Distrait';
  attentionValue.className = attentive ? 'attentive-true' : 'attentive-false';

  identityValue.textContent = identity || 'Inconnu';
  confidenceValue.textContent = confidence != null ? confidence + '%' : '-';

  lastUpdate.textContent = new Date().toLocaleTimeString();
}

startBtn.addEventListener('click', startCamera);
stopBtn.addEventListener('click', stopCamera);
