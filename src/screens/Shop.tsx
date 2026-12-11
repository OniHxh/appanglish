import { useState } from "react";
import { Mascot } from "../components/Mascot";
import { Button } from "../components/ui";
import { buy, toggleEquip } from "../lib/game";
import { MAX_FREEZES } from "../lib/progress";
import { SHOP } from "../lib/shop";
import { useStore } from "../store";

export function ShopScreen() {
  const { p, set } = useStore();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="screen">
      <h1>Boutique</h1>
      <p className="gems-big">💎 {p.gems} gemmes</p>
      <div className="shop-preview">
        <Mascot mood="happy" size={130} items={p.inventory.equipped} />
      </div>
      {msg && <p className="toast">{msg}</p>}
      <ul className="shop">
        {SHOP.map((item) => {
          const owned = p.inventory.owned.includes(item.id);
          const equipped = p.inventory.equipped.includes(item.id);
          return (
            <li key={item.id} className="shop-item">
              <span className="shop-icon">{item.icon}</span>
              <div className="shop-text">
                <b>{item.name}</b>
                <span className="muted small">
                  {item.desc}
                  {item.kind === "freeze" ? ` · en stock : ${p.streak.freezes}/${MAX_FREEZES}` : ""}
                </span>
              </div>
              {owned ? (
                <Button variant="secondary" className="small-btn" onClick={() => set((prev) => toggleEquip(prev, item.id))}>
                  {equipped ? "Retirer" : "Porter"}
                </Button>
              ) : (
                <Button
                  className="small-btn"
                  disabled={p.gems < item.price}
                  onClick={() => {
                    const r = buy(p, item.id);
                    if (r.error) setMsg(r.error);
                    else {
                      set(() => r.progress);
                      setMsg(`${item.icon} ${item.name} : acheté !`);
                    }
                  }}
                >
                  💎 {item.price}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
