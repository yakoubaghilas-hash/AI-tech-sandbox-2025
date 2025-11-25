require("dotenv").config();
const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");

// Chargement des variables d'environnement
const SUBSCRIPTION_KEY = process.env.VIDEO_INDEXER_SUBSCRIPTION_KEY;
const LOCATION = process.env.VIDEO_INDEXER_LOCATION; // ex: "trial" ou "westus2"
const ACCOUNT_ID = process.env.VIDEO_INDEXER_ACCOUNT_ID;
const VIDEO_FILE_PATH = process.env.VIDEO_FILE_PATH;

// 1. Récupérer un access token pour l'API Video Indexer
async function getAccessToken() {
  const url = `https://api.videoindexer.ai/Auth/${LOCATION}/Accounts/${ACCOUNT_ID}/AccessToken?allowEdit=true`;

  const headers = {
    "Ocp-Apim-Subscription-Key": SUBSCRIPTION_KEY,
  };

  const response = await axios.get(url, { headers });
  return response.data; // c’est juste une string, le token
}

// 2. Uploader la vidéo
async function uploadVideo(accessToken) {
  const url = `https://api.videoindexer.ai/${LOCATION}/Accounts/${ACCOUNT_ID}/Videos?accessToken=${encodeURIComponent(
    accessToken
  )}&name=${encodeURIComponent("ma_video_tp")}&language=fr-FR`;

  const form = new FormData();
  form.append("file", fs.createReadStream(VIDEO_FILE_PATH));

  const response = await axios.post(url, form, {
    headers: {
      ...form.getHeaders(),
    },
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
  });

  // L’API retourne des infos sur la vidéo, dont l’id
  return response.data.id;
}

// 3. Récupérer les insights (dont la transcription) pour une vidéo
async function getVideoInsights(accessToken, videoId) {
  const url = `https://api.videoindexer.ai/${LOCATION}/Accounts/${ACCOUNT_ID}/Videos/${videoId}/Index?accessToken=${encodeURIComponent(
    accessToken
  )}&language=fr-FR`;

  const response = await axios.get(url);
  return response.data;
}

// 4. Extraire la transcription (texte) des insights
function extractTranscriptText(insightsJson) {
  // En général, la transcription est dans insights.videos[0].insights.transcript
  // La structure peut varier selon la version, donc on protège un minimum
  const videos = insightsJson.videos || [];
  if (videos.length === 0) {
    return "";
  }

  const insights = videos[0].insights || {};
  const transcriptArray = insights.transcript || [];

  // On concatène tous les "text"
  const fullText = transcriptArray
    .map((t) => t.text)
    .filter(Boolean)
    .join(" ");

  return fullText;
}

// 5. Orchestration
async function main() {
  try {
    console.log("Obtention du token d'accès...");
    const token = await getAccessToken();

    console.log("Upload de la vidéo...");
    const videoId = await uploadVideo(token);
    console.log("Video uploadée, id:", videoId);
    console.log("ATTENTION: l'indexation peut prendre un peu de temps côté Azure.");

    // Dans un vrai TP, il faudrait boucler / attendre que l’indexation soit terminée.
    // Pour simplifier ici, on met juste un timeout de quelques secondes.
    // Pour un vrai projet, il faut vérifier le status de la vidéo.
    console.log("Attente 60 secondes pour laisser Azure indexer la vidéo...");
    await new Promise((resolve) => setTimeout(resolve, 60000));

    console.log("Récupération des insights...");
    const insights = await getVideoInsights(token, videoId);

    console.log("Extraction du texte de la transcription...");
    const transcriptText = extractTranscriptText(insights);

    // On sauvegarde le texte dans un fichier
    fs.writeFileSync("transcription.txt", transcriptText, "utf8");
    console.log("Transcription enregistrée dans transcription.txt");
  } catch (err) {
    console.error("Erreur :", err.response ? err.response.data : err.message);
  }
}

main();
