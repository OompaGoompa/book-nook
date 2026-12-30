/** Small portraits for choosing a companion without loading another WebGL canvas. */
export function PetFace({
  kind,
  color,
  sleep,
}: {
  kind: string;
  color: string;
  sleep?: boolean;
}) {
  const ink = "#382c32",
    cream = "#fff3de",
    pink = "#eea08d";
  const panda = kind === "panda",
    mask = kind === "raccoon",
    husky = kind === "husky",
    otter = kind === "otter",
    fox = kind === "fox",
    cat = kind === "cat";
  const sides = [-1, 1];
  return (
    <svg
      aria-hidden="true"
      viewBox="-25 -25 50 50"
      width="44"
      height="44"
      style={{ filter: "drop-shadow(0 2px 1px #43251426)" }}
    >
      {sides.map((d) => (
        <g key={d} transform={"scale(" + d + " 1)"}>
          {kind === "bunny" ? (
            <g transform="rotate(14 8 -10)">
              <ellipse cx="8" cy="-10" rx="5" ry="14" fill={color} />
              <ellipse cx="8" cy="-11" rx="2.5" ry="9" fill={pink} />
            </g>
          ) : cat || fox || husky ? (
            <>
              <path d="M3 -5 Q17 -23 18 -15 L19 6Z" fill={color} />
              <path d="M8 -4 L15 -12 16 -1Z" fill={fox ? ink : pink} />
            </>
          ) : kind === "dog" ? (
            <ellipse cx="16" cy="3" rx="7" ry="13" fill="#774531" />
          ) : (
            <>
              <circle cx="14" cy="-7" r="8" fill={panda ? ink : color} />
              <circle cx="14" cy="-7" r="5" fill={panda ? "#865954" : ink} />
            </>
          )}
        </g>
      ))}
      <ellipse cy="5" rx="18" ry="15" fill={color} />
      {cat &&
        [-4, 0, 4].map((x) => (
          <path
            key={x}
            d={"M" + x + " -9v4"}
            stroke="#ac5529"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ))}
      {sides.map((d) => (
        <g key={d} transform={"scale(" + d + " 1)"}>
          {(mask || panda) && (
            <ellipse
              cx="8"
              cy="4"
              rx={mask ? 10 : 5.5}
              ry={mask ? 5 : 7}
              transform="rotate(-20 8 4)"
              fill={ink}
            />
          )}
          {husky && (
            <path
              d="M0 7L2 -5 Q4 -6 7 0 Q14 -5 17 7 Q15 18 0 20Z"
              fill={cream}
            />
          )}
          {otter && <ellipse cx="3" cy="10" rx="10" ry="8" fill="#efd1a6" />}
          {fox && <path d="M0 11 Q10 11 19 2 Q17 18 0 20Z" fill={cream} />}
          {sleep ? (
            <path
              d="M3 4q4 4 8 0"
              fill="none"
              stroke="#291710"
              strokeWidth="2"
            />
          ) : (
            <>
              <ellipse
                cx="7"
                cy="4"
                rx="2.4"
                ry="3"
                fill={husky ? "#145688" : "#21161b"}
              />
              <circle cx="6.5" cy="3" r=".9" fill="white" />
            </>
          )}
          <ellipse cx="3" cy="11" rx="5" ry="4" fill={cream} />
          <path
            d="M0 10q1.8 3 4 1"
            fill="none"
            stroke={ink}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {(cat || otter) && <path d="M11 9l10 -2M11 11l9 2" stroke={ink} />}
        </g>
      ))}
      <ellipse cy="8.5" rx="2.6" ry="1.8" fill={ink} />
    </svg>
  );
}
