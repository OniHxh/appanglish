// Plan des 36 unités (titres affichés même si le contenu n'existe pas encore).
export type UnitPlan = { number: number; stage: 1 | 2 | 3; title: string; themeFr: string; color: string; emoji: string };

const C = ["#FF7A45", "#2BB673", "#3D8BFD", "#F5B400", "#E8508A", "#8A5CF6", "#14B8C4", "#F0663A", "#4CAF50"];

const raw: [string, string, string][] = [
  ["Hello!", "Premiers pas", "👋"],
  ["Me & You", "Moi et les autres", "👨‍👩‍👧"],
  ["Every Day", "Le quotidien", "⏰"],
  ["Let's Eat", "Restaurant et café", "🍔"],
  ["Shopping", "Magasins et argent", "🛍️"],
  ["Getting Around", "Se déplacer", "🚕"],
  ["Check-in", "Hôtel et logement", "🏨"],
  ["Last Weekend", "Raconter", "📸"],
  ["Plans & Help", "Projets et imprévus", "🧭"],
  ["Work & School", "Travail et études", "💼"],
  ["Free Time", "Loisirs et goûts", "🎸"],
  ["Compare", "Comparer", "⚖️"],
  ["Experiences", "Expériences", "🌎"],
  ["Just Happened", "Ce qui vient d'arriver", "⚡"],
  ["Calls & Texts", "Téléphone et messages", "📱"],
  ["Health on the Road", "Santé et problèmes en voyage", "🩺"],
  ["Tell a Story", "Raconter une histoire", "📖"],
  ["Plans & Ifs", "Projets et conditions", "🗺️"],
  ["The Job Interview", "Entretien d'embauche", "🤝"],
  ["Renting a Place", "Logement et location", "🔑"],
  ["Money & Banks", "Argent et banque", "🏦"],
  ["In the News", "Actualités simples", "📰"],
  ["Holidays", "Fêtes américaines", "🎃"],
  ["Game Day", "Sport", "🏈"],
  ["American Food", "Cuisine américaine", "🥧"],
  ["Regions", "Les régions des États-Unis", "🏜️"],
  ["Tech & Social", "Technologie et réseaux sociaux", "💻"],
  ["Our Planet", "Environnement", "🌱"],
  ["In My Opinion", "Donner son avis", "💬"],
  ["Emails & Messages", "Écrire un e-mail", "✉️"],
  ["The Big Trip", "Raconter un voyage", "🧳"],
  ["Fix It", "Résoudre un problème", "🛠️"],
  ["At the Doctor's", "Rendez-vous médical", "🏥"],
  ["People & Feelings", "Relations et sentiments", "❤️"],
  ["Phrasal Verbs", "Les verbes à particule", "🧩"],
  ["Final Road", "Révision finale B1", "🏁"],
];

export const UNIT_PLAN: UnitPlan[] = raw.map(([title, themeFr, emoji], i) => ({
  number: i + 1,
  stage: i < 9 ? 1 : i < 18 ? 2 : 3,
  title,
  themeFr,
  color: C[i % C.length],
  emoji,
}));

export const STAGES = [
  { stage: 1, label: "Étape 1 — A1", days: [1, 90] },
  { stage: 2, label: "Étape 2 — A2", days: [91, 180] },
  { stage: 3, label: "Étape 3 — B1", days: [181, 360] },
] as const;

export const TOTAL_DAYS = 360;
