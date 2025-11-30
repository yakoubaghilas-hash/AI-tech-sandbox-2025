const dotenv = require("dotenv").config();
const express = require("express");
const multer = require("multer");
const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("ffmpeg-static");
const fs = require("fs");
const path = require("path");
const sdk = require("microsoft-cognitiveservices-speech-sdk");

const app = express();
const port = process.env.PORT || 3000;

// ------------------ CONFIG AZURE SPEECH ------------------
const speechKey = process.env.SPEECH_KEY;      // à définir dans tes variables d'env
const speechRegion = process.env.SPEECH_REGION; // ex: "francecentral"

// Vérification rapide
if (!speechKey || !speechRegion) {
  console.warn("⚠️ SPEECH_KEY ou SPEECH_REGION non définis. Pense à les configurer !");
}

// ------------------ ROUTES SIMPLES ------------------
app.get("/", (req, res) => {
  res.send("TP Azure Node.js + Speech SDK 👋");
});

app.get("/api/bonjour", (req, res) => {
  res.json({ message: "Bonjour, Azure depuis Node.js !" });
});

// ------------------ UPLOAD & STT STREAM ------------------

// Config multer (upload dans un dossier temporaire)
const upload = multer({ dest: "uploads/" });

/**
 * POST /api/stt-stream
 * Body: form-data avec un champ "audio" contenant un fichier .mp3
 */
app.post("/api/stt-stream", upload.single("audio"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier audio fourni (champ 'audio')." });
  }

  const mp3Path = req.file.path;
  console.log("📥 Fichier MP3 reçu :", mp3Path);

  try {
    // On va utiliser ffmpeg pour décoder MP3 -> WAV (PCM)
    const wavPath = mp3Path + ".wav";

    // Configurer ffmpeg
    ffmpeg.setFfmpegPath(ffmpegPath);

    // Convertir MP3 vers WAV (16 kHz, mono, 16 bits)
    await new Promise((resolve, reject) => {
      ffmpeg(mp3Path)
        .outputOptions([
          "-acodec pcm_s16le",
          "-ac 1",
          "-ar 16000"
        ])
        .on("end", () => {
          console.log("🎧 Conversion MP3 -> WAV terminée :", wavPath);
          resolve();
        })
        .on("error", (err) => {
          console.error("Erreur ffmpeg :", err);
          reject(err);
        })
        .save(wavPath);
    });

    // Maintenant on envoie le WAV au Speech SDK (en streaming depuis un fichier)
    const pushStream = sdk.AudioInputStream.createPushStream();

    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);
    const speechConfig = sdk.SpeechConfig.fromSubscription(speechKey, speechRegion);
    speechConfig.speechRecognitionLanguage = "fr-FR"; // langue de reconnaissance

    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

    let finalText = "";

    recognizer.recognizing = (s, e) => {
      console.log(`⏳ Intermédiaire: ${e.result.text}`);
    };

    recognizer.recognized = (s, e) => {
      if (e.result.reason === sdk.ResultReason.RecognizedSpeech) {
        console.log(`✅ Reconnu: ${e.result.text}`);
        finalText += e.result.text + " ";
      } else if (e.result.reason === sdk.ResultReason.NoMatch) {
        console.log("❌ Aucun speech reconnu.");
      }
    };

    recognizer.speechEndDetected = (s, e) => {
      console.log("🛑 Fin de détection de speech.");
    };

    recognizer.canceled = (s, e) => {
      console.error("⚠️ Canceled:", e.errorDetails);
    };

    recognizer.sessionStopped = (s, e) => {
      console.log("🔚 Session stopped.");
    };

    // Lancer la reco en continu
    await new Promise((resolve, reject) => {
      recognizer.startContinuousRecognitionAsync(
        () => {
          console.log("🚀 Reconnaissance continue démarrée.");

          // Lire le fichier WAV et pousser dans le pushStream
          const readStream = fs.createReadStream(wavPath);
          readStream.on("data", (chunk) => {
            pushStream.write(chunk);
          });
          readStream.on("end", () => {
            console.log("📤 Fin du flux audio.");
            pushStream.close();
          });
        },
        (err) => {
          console.error("Erreur startContinuousRecognitionAsync :", err);
          reject(err);
        }
      );

      // Attendre la fin (on simplifie: timeout pour laisser le temps à la reco)
      setTimeout(() => {
        recognizer.stopContinuousRecognitionAsync(
          () => {
            console.log("✅ Reconnaissance terminée.");
            resolve();
          },
          (err) => {
            console.error("Erreur stopContinuousRecognitionAsync :", err);
            reject(err);
          }
        );
      }, 10000); // 10s -> à ajuster selon la longueur de l'audio
    });

    // Répondre au client avec le texte final
    res.json({
      message: "Transcription terminée",
      text: finalText.trim()
    });

    // Nettoyage fichiers temporaires
    fs.unlink(mp3Path, () => {});
    fs.unlink(wavPath, () => {});

  } catch (err) {
    console.error("Erreur générale :", err);
    res.status(500).json({ error: "Erreur pendant la transcription.", details: err.message });

    // Nettoyage fichiers temporaires
    fs.unlink(mp3Path, () => {});
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
