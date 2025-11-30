const fs = require("fs");
const path = require("path");
const { ComputerVisionClient } = require("@azure/cognitiveservices-computervision");
const { ApiKeyCredentials } = require("@azure/ms-rest-js");

// Clé et endpoint
const key = "C3WdS2gmfLmqq3OlsEcHGFa7LVRQg5HBqfawGOpxmMZ28Z8PsTFlJQQJ99BKACYeBjFXJ3w3AAAFACOG9tPy";
const endpoint = "https://eastus.api.cognitive.microsoft.com/";

const client = new ComputerVisionClient(
  new ApiKeyCredentials({ inHeader: { "Ocp-Apim-Subscription-Key": key } }),
  endpoint
);

const imagesFolder = path.join(__dirname, "images");

// Fonction pour générer la caption d'une image locale
async function generateCaptionForImage(filePath) {
  // Lire le fichier en buffer
  const imageBuffer = fs.readFileSync(filePath);

  // describeImageInStream accepte maintenant un buffer
  const result = await client.describeImageInStream(imageBuffer, { maxCandidates: 1 });

  if (result.captions.length > 0) {
    return result.captions.map(caption => `${caption.text} (confiance: ${caption.confidence})`).join(", ");
  } else {
    return "Aucune caption générée";
  }
}

// Parcourir toutes les images du dossier
async function main() {
  const files = fs.readdirSync(imagesFolder).filter(file => /\.(jpg|jpeg|png)$/i.test(file));

  for (const file of files) {
    const filePath = path.join(imagesFolder, file);
    console.log(`\nImage : ${file}`);
    const caption = await generateCaptionForImage(filePath);
    console.log(`Caption : ${caption}`);
  }
}

main();
