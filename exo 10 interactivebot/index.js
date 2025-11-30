// index.js
require('dotenv').config();

const restify = require('restify');
const { BotFrameworkAdapter } = require('botbuilder');
const { EchoBot } = require('./bot');

// Charger les variables d'environnement
const PORT = process.env.PORT || 3978;
const APP_ID = process.env.MICROSOFT_APP_ID || '';
const APP_PASSWORD = process.env.MICROSOFT_APP_PASSWORD || '';

// Adapter pour connecter Bot Framework / Direct Line Speech
const adapter = new BotFrameworkAdapter({
    appId: APP_ID,
    appPassword: APP_PASSWORD
});

// Gestion basique des erreurs
adapter.onTurnError = async (context, error) => {
    console.error(`\n [onTurnError] Erreur non gérée: ${ error }`);
    await context.sendActivity('Désolé, une erreur est survenue.');
};

// Créer l'instance du bot
const bot = new EchoBot();

// Créer le serveur Restify
const server = restify.createServer();

// ⚠️ Important : plugins Restify (pour parser le JSON du body)
server.use(restify.plugins.bodyParser());

server.listen(PORT, () => {
    console.log(`\nServeur démarré sur le port ${PORT}`);
    console.log(`Endpoint messages: http://localhost:${PORT}/api/messages`);
});

// Endpoint pour les messages (utilisé par Direct Line / Direct Line Speech)
// -> handler "callback-based" : (req, res, next) + on appelle next()
server.post('/api/messages', (req, res, next) => {
    adapter.processActivity(req, res, async (context) => {
        await bot.run(context);
        // Dire à Restify qu'on a fini
        next();
    });
});
