// Messages de Rocky (pool varié, en français avec un peu d'anglais).
export const HOME_MESSAGES = [
  "Prêt pour la route ? Let's go!",
  "Un peu chaque jour, c'est comme ça qu'on avance. Keep going!",
  "Aujourd'hui, on apprend des mots qui servent vraiment.",
  "Hey! Content de te revoir.",
  "Prochain arrêt : ta leçon du jour 🚐",
  "Les Américains disent « awesome » pour tout. Toi aussi, tu es awesome.",
  "Petit rappel : regarder une série en VO, ça compte aussi !",
  "On ne vise pas la perfection, on vise le progrès.",
  "Every day counts! Chaque jour compte.",
  "J'ai fait le plein d'essence (gas, pas petrol 😉). On y va ?",
  "Ta série te regarde 🔥",
  "Dix minutes maintenant valent mieux qu'une heure demain.",
  "You got this! Tu vas y arriver.",
  "Les erreurs, c'est le carburant de l'apprentissage.",
  "Fais tes révisions : ta mémoire te dira thank you.",
  "Un road trip se fait kilomètre par kilomètre… pardon, mile par mile.",
  "Sors ton sac à dos, on part à l'aventure !",
  "Aujourd'hui est un bon jour pour apprendre. Today is a good day!",
  "Je garde ta place dans le van.",
  "Écoute, répète, recommence. That's the secret!",
  "Bonjour ! Enfin… Hi!",
  "Prêt à épater les serveurs de New York ?",
];

export const CORRECT_MESSAGES = ["Great job!", "Awesome!", "Nice!", "Bravo !", "Perfect!", "Yes!", "Exactement !", "Way to go!"];
export const WRONG_MESSAGES = ["Pas grave, on continue.", "Presque !", "Oops! On retient la bonne réponse.", "Ça viendra !", "Don't worry!"];

export const pickMsg = (list: string[]) => list[Math.floor(Math.random() * list.length)];
