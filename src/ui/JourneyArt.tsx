// Original vector vignette for the daily goal card.
export function JourneyArt() {
  return (
    <svg aria-hidden viewBox="0 0 190 170" className="j-art">
      <defs>
        <linearGradient id="j-fur" x2=".3" y2="1">
          <stop stopColor="#ffbb63" />
          <stop offset="1" stopColor="#c75529" />
        </linearGradient>
        <radialGradient id="j-sky">
          <stop stopColor="#ffd385" stopOpacity=".3" />
          <stop offset="1" stopColor="#ffb669" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="118" cy="68" r="93" fill="url(#j-sky)" />
      <path fill="#ffe6a4" d="M132 14a20 20 0 1 0 21 29 19 19 0 0 1-21-29" />
      {[
        [28, 50],
        [86, 30],
        [55, 71],
        [167, 57],
        [102, 58],
        [48, 21],
        [156, 19],
        [17, 85],
      ].map(([x, y], i) => (
        <path
          key={x}
          transform={
            "translate(" +
            x +
            " " +
            y +
            ") scale(" +
            (i % 3 === 0 ? 0.95 : 0.55) +
            ")"
          }
          d="M0-7Q1 0 6 0Q1 1 0 7Q-1 0 -6 0Q-1-1 0-7"
          fill="#ffdda0"
        />
      ))}
      <path d="M0 165Q63 84 127 97T190 58V170H0" fill="#24534c" />
      <path d="M26 170Q96 121 128 128T190 97V170" fill="#133f3d" />
      {[
        [43, 116, 0.7],
        [165, 78, 1],
        [148, 104, 0.6],
        [180, 87, 0.8],
      ].map(([x, y, k]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ") scale(" + k + ")"}
          d="M0 0l-11 22h5l-10 16h8l-14 22h44L8 38h8L6 22h5z"
          fill="#103b38"
        />
      ))}
      <g transform="rotate(-4 100 150)">
        {[
          ["#dc7850", 26, 143, 122],
          ["#e9b557", 39, 125, 118],
          ["#599e92", 28, 107, 110],
        ].map(([c, x, y, w]) => (
          <g key={c} transform={"translate(" + x + " " + y + ")"}>
            <rect width={w} height="19" fill={String(c)} rx="4" />
            <path
              d="M9 3v13m4-13v13M24 9h27"
              stroke="#ffdda6"
              strokeWidth="1.5"
            />
            <path fill="#fbe1b2" d={"M" + (+w - 29) + " 3q-7 6 0 13h29V3Z"} />
            <path d={"M" + (+w - 29) + " 9h29"} stroke="#c89463" />
          </g>
        ))}
        <path d="M110 128l-1 20 6-5 5 5 1-20z" fill="#b24f3d" />
        <ellipse cx="83" cy="106" rx="54" ry="5" fill="#18332b" opacity=".35" />
        <path
          d="M54 101C39 83 53 65 77 65c41 0 40 18 48 22 12 4 18-10 12-20 14 9 15 36-5 39H62Z"
          fill="url(#j-fur)"
        />
        <path d="M138 67q13 9 9 26l-6-4-1 4-8-6q10-5 6-20" fill="#ffda9c" />
        <path
          d="M85 68l-6 12m18-9-6 10m16-5-5 8"
          fill="none"
          stroke="#ad4928"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g transform="rotate(7 54 93)">
          <path d="M31 93L24 58Q35 58 47 70L64 70 83 58 79 92" fill="#e68745" />
          <path d="m30 65 5 16 8-8zm47 0-5 16-7-8" fill="#813d30" />
          <ellipse cx="54" cy="89" rx="30" ry="22" fill="url(#j-fur)" />
          <path
            d="M48 68l2 8m8-9-1 7"
            stroke="#ba592c"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="53" cy="99" rx="14" ry="9" fill="#ffdfb0" />
          <path
            d="M36 89q5 6 10 0m14 0q5 6 10 0M49 99q4 3 4-2 1 5 5 2"
            fill="none"
            stroke="#542d26"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path d="M49 94h8q-4 7-8 0" fill="#522b22" />
        </g>
        <ellipse cx="84" cy="106" rx="12" ry="6" fill="#ffe6bd" />
        <path d="M85 107v4m5-4v4" stroke="#cd8656" strokeWidth="1.4" />
      </g>
    </svg>
  );
}
