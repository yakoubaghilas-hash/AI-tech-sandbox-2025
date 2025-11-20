require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Variables Azure
const key = process.env.AZURE_TRANSLATOR_KEY;
const endpoint = process.env.AZURE_TRANSLATOR_ENDPOINT; // ex: https://<nom-du-service>.cognitiveservices.azure.com
const region = process.env.AZURE_TRANSLATOR_REGION;     // ex: westeurope

// Route de traduction
app.post('/translate', async (req, res) => {
    const { text } = req.body;
    if (!text) return res.status(400).send({ error: "No text provided" });

    try {
        const toLanguage = 'fr'; // tu peux le rendre dynamique si tu veux
        const url = `${endpoint}/translator/text/v3.0/translate?api-version=3.0&to=${toLanguage}`;

        const response = await axios.post(url, [{ Text: text }], {
            headers: {
                'Ocp-Apim-Subscription-Key': key,
                'Ocp-Apim-Subscription-Region': region,
                'Content-Type': 'application/json'
            }
        });

        const translated = response.data[0].translations[0].text;
        res.json({ translated });
    } catch (error) {
        console.error('Erreur API Azure Translator :', error.response?.data || error.message);
        res.status(500).send({ error: "Translation failed" });
    }
});

// Page d'accueil
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Lancement serveur
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
