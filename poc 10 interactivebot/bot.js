// bot.js
const { ActivityHandler, MessageFactory } = require('botbuilder');

class EchoBot extends ActivityHandler {
    constructor() {
        super();

        // Quand le bot reçoit un message
        this.onMessage(async (context, next) => {
            const text = context.activity.text || '';

            // Petite logique de démo
            let replyText;
            if (text.toLowerCase().includes('bonjour')) {
                replyText = "Salut ! Je suis ton bot Direct Line Speech 🤖. Tu peux me parler en vocal via Direct Line Speech.";
            } else if (text.toLowerCase().includes('aide')) {
                replyText = "Je peux répéter ce que tu dis, ou répondre à quelques mots-clés comme 'bonjour', 'aide', 'bye'.";
            } else if (text.toLowerCase().includes('bye')) {
                replyText = "À plus ! 👋";
            } else {
                replyText = `Tu as dit : "${text}"`;
            }

            await context.sendActivity(MessageFactory.text(replyText));
            await next();
        });

        // Quand un nouveau membre rejoint (ex : début de conversation)
        this.onMembersAdded(async (context, next) => {
            const membersAdded = context.activity.membersAdded;
            for (let member of membersAdded) {
                if (member.id !== context.activity.recipient.id) {
                    await context.sendActivity("Bienvenue ! Parle-moi (ou parle en vocal si tu utilises Direct Line Speech).");
                }
            }
            await next();
        });
    }
}

module.exports.EchoBot = EchoBot;
