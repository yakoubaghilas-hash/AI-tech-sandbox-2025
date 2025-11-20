require('dotenv').config();
const axios = require('axios');

const key = process.env.AZURE_TRANSLATOR_KEY;
const endpoint = process.env.AZURE_TRANSLATOR_ENDPOINT;

async function translateText(text, toLanguage = 'fr') {
    // const url = `${endpoint}/translate?api-version=3.0&to=${toLanguage}`;
    const url = `${endpoint}/translator/text/v3.0/translate?api-version=3.0&to=${toLanguage}`;

    try {
        const response = await axios.post(url, [{ Text: text }], {
            headers: {
                'Ocp-Apim-Subscription-Key': key,
                'Content-Type': 'application/json'
            }
        });
        return response.data[0].translations[0].text;
    } catch (error) {
        console.error('Erreur de traduction :', error.response ? error.response.data : error.message);
    }
}

// Exemple d'utilisation
(async () => {
    const texte = "Hello world! Welcome to AI translation with Node.js.";
    const traduction = await translateText(texte, 'fr');
    console.log('Texte original :', texte);
    console.log('Traduction :', traduction);
})();
