const axios = require('axios');

class MyBot {
    constructor() {}

    async onTurn(turnContext) {
        if (turnContext.activity.type === 'message') {
            const userText = turnContext.activity.text;

            // Appel à app1 (container)
            try {
                const response = await axios.post(
                    process.env.APP1_ENDPOINT || 'http://localhost:3000/interpret',
                    { message: userText }
                );
                const { intent, entities } = response.data;

                let reply;
                switch (intent) {
                    case 'GetOpeningHours':
                        reply = "Nos horaires sont de 9h à 18h du lundi au vendredi.";
                        break;
                    case 'GetOrderStatus':
                        reply = `Je vais vérifier le statut de ta commande${entities?.orderId ? " " + entities.orderId : ""}.`;
                        break;
                    case 'TalkToHuman':
                        reply = "Je te mets en relation avec un agent humain.";
                        break;
                    default:
                        reply = "Je ne suis pas sûr de comprendre, peux-tu reformuler ?";
                }

                await turnContext.sendActivity(reply);
            } catch (err) {
                console.error(err.message);
                await turnContext.sendActivity("Désolé, je rencontre un problème technique.");
            }
        }
    }
}

module.exports.MyBot = MyBot;
