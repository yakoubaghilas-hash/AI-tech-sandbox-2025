// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');

// ✅ Correctif fetch pour CommonJS / Node 18+
// si node-fetch installé : npm install node-fetch
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

const app = express();
const port = process.env.PORT || 3000;

const AZURE_FACE_ENDPOINT = process.env.AZURE_FACE_ENDPOINT;
const AZURE_FACE_KEY = process.env.AZURE_FACE_KEY;

// Vérification basique des variables d'env
if (!AZURE_FACE_ENDPOINT || !AZURE_FACE_KEY) {
  console.warn('⚠️ AZURE_FACE_ENDPOINT ou AZURE_FACE_KEY non définis dans .env !');
}

app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use(express.static('public'));

const upload = multer({ storage: multer.memoryStorage() });

// Simple route de test
app.get('/api/ping', (req, res) => {
  res.json({ message: 'pong' });
});

/**
 * Fonction utilitaire : appelle Azure Face API /detect
 * avec une image (Buffer) et renvoie les infos utiles.
 */
async function callAzureFaceDetect(imageBuffer) {
  const url = `${AZURE_FACE_ENDPOINT}/face/v1.0/detect` +
    '?returnFaceAttributes=headPose,blur,occlusion' +
    '&recognitionModel=recognition_04' +
    '&returnRecognitionModel=false' +
    '&detectionModel=detection_03';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': AZURE_FACE_KEY,
      'Content-Type': 'application/octet-stream'
    },
    body: imageBuffer
  });

  if (!response.ok) {
    const text = await response.text();
    console.error('Azure Face API error:', response.status, text);
    throw new Error(`Azure Face API error: ${response.status}`);
  }

  const data = await response.json();
  return data; // tableau de visages détectés
}

/**
 * LOGIQUE MÉTIER :
 * - present = true si au moins 1 visage
 * - attentive = basé sur headPose (yaw/pitch/roll)
 * - identity = simulée
 */
function analyzeFaceData(faceDataArray) {
  const result = {
    present: false,
    attentive: false,
    identity: 'Unknown',
    confidence: 0
  };

  if (!Array.isArray(faceDataArray) || faceDataArray.length === 0) {
    return result;
  }

  const face = faceDataArray[0];
  result.present = true;
  result.confidence = 90;

  if (face.faceAttributes && face.faceAttributes.headPose) {
    const { pitch, roll, yaw } = face.faceAttributes.headPose;
    const maxAngle = Math.max(Math.abs(pitch || 0), Math.abs(roll || 0), Math.abs(yaw || 0));
    result.attentive = maxAngle < 20;
  } else {
    result.attentive = false;
  }

  const identities = ['Alice', 'Bob', 'Charlie', 'Unknown'];
  result.identity = identities[Math.floor(Math.random() * identities.length)];

  return result;
}

/**
 * ROUTE PRINCIPALE : /api/analyze
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    const base64Data = imageBase64.split(',')[1];
    const imageBuffer = Buffer.from(base64Data, 'base64');

    const faceData = await callAzureFaceDetect(imageBuffer);
    const analysis = analyzeFaceData(faceData);

    res.json(analysis);
  } catch (err) {
    console.error('Erreur dans /api/analyze :', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

/**
 * Variante: /api/analyze-upload
 */
app.post('/api/analyze-upload', upload.single('frame'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const imageBuffer = req.file.buffer;
    const faceData = await callAzureFaceDetect(imageBuffer);
    const analysis = analyzeFaceData(faceData);

    res.json(analysis);
  } catch (err) {
    console.error('Erreur dans /api/analyze-upload :', err);
    res.status(500).json({ error: 'internal_error' });
  }
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
