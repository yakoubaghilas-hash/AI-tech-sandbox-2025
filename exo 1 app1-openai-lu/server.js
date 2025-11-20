const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// Variables d'environnement (on les passera au container)
const OPENAI_ENDPOINT = "https://openai-lu1.openai.azure.com/"; // ex: https://openai-lu1.openai.azure.com
const OPENAI_KEY = "Em8byYWC8C5UWzqkG4i2bddrJYXfZT9Lmv4XvpKMMRP9M2FejwvFJQQJ99BKAC5T7U2XJ3w3AAABACOGekOH";
const OPENAI_DEPLOYMENT = process.env.OPENAI_DEPLOYMENT || "gpt-4o-mini";

app.post('/interpret', async (req, res) => {
  const userMessage = req.body.message;

  try {
    const response = await axios.post(
      `${OPENAI_ENDPOINT}/openai/deployments/${OPENAI_DEPLOYMENT}/chat/completions?api-version=2024-02-15-preview`,
      {
        messages: [
          {
            role: "system",
            content: `
Tu es un moteur de compréhension du langage pour un bot de service client.
Tu dois répondre uniquement avec un JSON de la forme :
{
  "intent": "<nom de l'intention>",
  "entities": { ... }
}

Intents possibles :
- GetOpeningHours : l'utilisateur veut connaître les horaires d'ouverture.
- GetOrderStatus : l'utilisateur demande le statut d'une commande. (entité "orderId" si possible)
- TalkToHuman : l'utilisateur veut parler à un humain.
Si tu ne sais pas, mets "intent": "Unknown".
`
          },
          {
            role: "user",
            content: userMessage
          }
        ],
        temperature: 0.2
      },
      {
        headers: {
          "api-key": OPENAI_KEY,
          "Content-Type": "application/json"
        }
      }
    );

    const reply = response.data.choices[0].message.content;
    // On suppose que le modèle renvoie un JSON valide
    const parsed = JSON.parse(reply);
    res.json(parsed);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: "Error interpreting message" });
  }
});

app.listen(3000, () => {
  console.log('app1 (Azure OpenAI LU) running on port 3000');
});
