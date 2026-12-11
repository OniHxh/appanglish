// Boutique (§9) : gel de série, recharge de cœurs, accessoires de Rocky.
export type ShopItem = { id: string; name: string; desc: string; price: number; icon: string; kind: "freeze" | "hearts" | "cosmetic" };

export const SHOP: ShopItem[] = [
  { id: "freeze", name: "Gel de série", desc: "Protège ta série un jour manqué (2 max.)", price: 50, icon: "🧊", kind: "freeze" },
  { id: "hearts", name: "Recharge de cœurs", desc: "Remet tes cœurs à 5", price: 100, icon: "❤️", kind: "hearts" },
  { id: "sunglasses", name: "Lunettes de soleil", desc: "Pour la route 66", price: 60, icon: "🕶️", kind: "cosmetic" },
  { id: "bandana", name: "Bandana", desc: "Style road trip", price: 50, icon: "🧣", kind: "cosmetic" },
  { id: "cowboy", name: "Chapeau de cowboy", desc: "Remplace la casquette", price: 120, icon: "🤠", kind: "cosmetic" },
  { id: "camera", name: "Appareil photo", desc: "Pour les cartes postales", price: 80, icon: "📷", kind: "cosmetic" },
  { id: "star", name: "Badge étoile", desc: "Sur le sac à dos", price: 40, icon: "⭐", kind: "cosmetic" },
];
