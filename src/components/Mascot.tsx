// Rocky, raton laveur voyageur (casquette + sac à dos). Personnage original, dessiné en SVG.
export type Mood = "neutral" | "happy" | "excited" | "sad" | "encouraging" | "sleeping";

type Props = { mood?: Mood; size?: number; items?: string[]; className?: string };

const FUR = "#8E8A99";
const FUR_DARK = "#6C6878";
const MASK = "#2E2A35";
const CREAM = "#F6F1E7";

export function Mascot({ mood = "neutral", size = 120, items = [], className = "" }: Props) {
  const has = (id: string) => items.includes(id);
  const closed = mood === "happy" || mood === "excited";
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`mascot mascot-${mood} ${className}`}
      role="img"
      aria-label={`Rocky (${mood})`}
    >
      {/* Queue rayée */}
      <g transform="rotate(-35 160 160)">
        <ellipse cx="165" cy="160" rx="16" ry="42" fill={FUR} />
        <path d="M150 140 h30 M149 158 h32 M151 176 h28" stroke={MASK} strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="165" cy="121" rx="10" ry="8" fill={MASK} />
      </g>

      {/* Corps */}
      <ellipse cx="100" cy="168" rx="48" ry="32" fill={FUR} />
      <ellipse cx="100" cy="175" rx="28" ry="20" fill={CREAM} />
      {/* Bras */}
      {mood === "excited" ? (
        <>
          <path d="M58 150 Q40 120 46 104" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M142 150 Q160 120 154 104" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
        </>
      ) : mood === "encouraging" ? (
        <>
          <path d="M60 158 Q50 175 62 186" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M140 158 Q160 150 160 132" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
          <circle cx="160" cy="126" r="7" fill={FUR_DARK} />
        </>
      ) : (
        <>
          <path d="M60 158 Q50 175 62 186" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M140 158 Q150 175 138 186" stroke={FUR_DARK} strokeWidth="14" strokeLinecap="round" fill="none" />
        </>
      )}
      {/* Bretelles du sac à dos */}
      <path d="M72 146 L80 196 M128 146 L120 196" stroke="#C0702F" strokeWidth="7" strokeLinecap="round" />
      {has("star") && <path d="M124 168 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#FFC83D" stroke="#C99400" strokeWidth="1" />}
      {has("camera") && (
        <g>
          <path d="M84 150 Q100 170 116 150" stroke={MASK} strokeWidth="2" fill="none" />
          <rect x="90" y="160" width="22" height="15" rx="3" fill="#3A3F4A" />
          <circle cx="101" cy="167.5" r="4.5" fill="#9FD3FF" stroke="#1D2129" strokeWidth="2" />
        </g>
      )}
      {has("bandana") && <path d="M66 138 Q100 152 134 138 L100 168 Z" fill="#E43D3D" stroke="#B52222" strokeWidth="2" />}

      {/* Oreilles */}
      <circle cx="56" cy="56" r="19" fill={FUR} />
      <circle cx="144" cy="56" r="19" fill={FUR} />
      <circle cx="56" cy="58" r="10" fill="#E9A8B6" />
      <circle cx="144" cy="58" r="10" fill="#E9A8B6" />

      {/* Tête */}
      <ellipse cx="100" cy="98" rx="62" ry="52" fill={FUR} />
      {/* Sourcils clairs */}
      <ellipse cx="74" cy="76" rx="18" ry="7" fill={CREAM} transform={mood === "sad" ? "rotate(12 74 76)" : ""} />
      <ellipse cx="126" cy="76" rx="18" ry="7" fill={CREAM} transform={mood === "sad" ? "rotate(-12 126 76)" : ""} />
      {/* Masque */}
      <path d="M44 98 Q50 80 74 84 Q92 88 100 96 Q108 88 126 84 Q150 80 156 98 Q150 114 126 110 Q108 108 100 104 Q92 108 74 110 Q50 114 44 98 Z" fill={MASK} />
      {/* Museau */}
      <ellipse cx="100" cy="122" rx="30" ry="22" fill={CREAM} />

      {/* Yeux */}
      {mood === "sleeping" ? (
        <>
          <path d="M64 98 Q74 104 84 98" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M116 98 Q126 104 136 98" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : closed ? (
        <>
          <path d="M64 100 Q74 88 84 100" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M116 100 Q126 88 136 100" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : mood === "encouraging" ? (
        <>
          <circle cx="74" cy="97" r="9" fill="#fff" />
          <circle cx="76" cy="98" r="5" fill="#1A1720" />
          <circle cx="78" cy="96" r="1.6" fill="#fff" />
          <path d="M116 98 Q126 92 136 98" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="74" cy="97" r="9" fill="#fff" />
          <circle cx="126" cy="97" r="9" fill="#fff" />
          <circle cx={mood === "sad" ? 74 : 76} cy={mood === "sad" ? 100 : 98} r="5" fill="#1A1720" />
          <circle cx={mood === "sad" ? 126 : 128} cy={mood === "sad" ? 100 : 98} r="5" fill="#1A1720" />
          <circle cx="78" cy="96" r="1.6" fill="#fff" />
          <circle cx="130" cy="96" r="1.6" fill="#fff" />
        </>
      )}
      {has("sunglasses") && mood !== "sleeping" && (
        <g>
          <rect x="58" y="87" width="34" height="20" rx="8" fill="#15131A" />
          <rect x="108" y="87" width="34" height="20" rx="8" fill="#15131A" />
          <path d="M92 95 h16" stroke="#15131A" strokeWidth="4" />
          <path d="M64 92 l8 0" stroke="#5B5866" strokeWidth="3" strokeLinecap="round" />
          <path d="M114 92 l8 0" stroke="#5B5866" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Nez */}
      <ellipse cx="100" cy="112" rx="9" ry="6" fill="#1A1720" />
      <ellipse cx="97" cy="110" rx="3" ry="1.6" fill="#5B5866" />
      {/* Bouche */}
      {mood === "sad" ? (
        <path d="M88 132 Q100 124 112 132" stroke="#1A1720" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : mood === "sleeping" ? (
        <ellipse cx="100" cy="128" rx="4" ry="3" fill="#1A1720" />
      ) : closed ? (
        <path d="M84 122 Q100 144 116 122 Z" fill="#7A2A36" stroke="#1A1720" strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <path d="M100 118 v6 M88 124 Q100 134 112 124" stroke="#1A1720" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      {(closed || mood === "encouraging") && (
        <>
          <ellipse cx="62" cy="120" rx="8" ry="5" fill="#F39BAE" opacity="0.6" />
          <ellipse cx="138" cy="120" rx="8" ry="5" fill="#F39BAE" opacity="0.6" />
        </>
      )}

      {/* Couvre-chef */}
      {has("cowboy") ? (
        <g>
          <ellipse cx="100" cy="56" rx="76" ry="14" fill="#9A5B2B" />
          <path d="M66 56 Q64 18 100 18 Q136 18 134 56 Z" fill="#B06A33" />
          <path d="M68 46 Q100 54 132 46 L133 54 Q100 62 67 54 Z" fill="#4A2A15" />
        </g>
      ) : (
        <g>
          <path d="M50 60 Q52 22 100 20 Q148 22 150 60 Z" fill="#E8453C" />
          <path d="M98 21 Q96 40 100 60" stroke="#C3302A" strokeWidth="3" fill="none" />
          <path d="M120 58 Q160 52 182 64 Q160 72 128 66 Z" fill="#C3302A" />
          <circle cx="100" cy="22" r="5" fill="#C3302A" />
          <circle cx="76" cy="42" r="9" fill="#FFF3DB" />
          <path d="M72 42 l3 3 6 -7" stroke="#E8453C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {mood === "sleeping" && (
        <text x="150" y="40" fontSize="22" fontWeight="800" fill="#8A5CF6" fontFamily="Nunito, sans-serif">
          z<tspan dx="2" dy="-10" fontSize="16">z</tspan>
        </text>
      )}
    </svg>
  );
}

export function MascotBubble({ text, mood = "neutral", items, size = 96 }: { text: string; mood?: Mood; items?: string[]; size?: number }) {
  return (
    <div className="mascot-bubble">
      <Mascot mood={mood} size={size} items={items} />
      <div className="bubble">{text}</div>
    </div>
  );
}
