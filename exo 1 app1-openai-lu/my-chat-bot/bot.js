const { ActivityHandler } = require('botbuilder');
const axios = require('axios');

class MyBot extends ActivityHandler {
    constructor() {
        super();

        // Gestion des messages
        this.onMessage(async (context, next) => {
            const userText = context.activity.text;

            try {
                // Appel à app1 (container)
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
                        reply = `Je vais vérifier le statut de ta commande${
                            entities?.orderId ? " " + entities.orderId : ""
                        }.`;
                        break;
                    case 'TalkToHuman':
                        reply = "Je te mets en relation avec un agent humain.";
                        break;
                    default:
                        reply = "Je ne suis pas sûr de comprendre, peux-tu reformuler ?";
                }

                await context.sendActivity(reply);
            } catch (err) {
                console.error(err.message);
                await context.sendActivity("Désolé, je rencontre un problème technique.");
            }

            await next();
        });

        // Message de bienvenue
        this.onMembersAdded(async (context, next) => {
            const membersAdded = context.activity.membersAdded || [];
            for (const member of membersAdded) {
                if (member.id !== context.activity.recipient.id) {
                    await context.sendActivity("Bonjour, je suis le bot app1 🤖");
                }
            }
            await next();
        });
    }
}

module.exports = { MyBot };
