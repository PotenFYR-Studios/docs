interface ServerUnitProps {
  offset: number;
  active?: boolean;
}

function ServerUnit({ offset, active = false }: ServerUnitProps) {
  return (
    <g transform={`translate(0 ${offset})`}>
      <path
        d="M90 190 300 90 510 185 300 290 90 190Z"
        fill={active ? "url(#server-top-gradient)" : "var(--server-top)"}
        stroke="var(--server-stroke)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M90 190 300 290v60L90 250V190Z"
        fill="var(--server-front)"
        stroke="var(--server-stroke)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M300 290 510 185v60L300 350v-60Z"
        fill="var(--server-side)"
        stroke="var(--server-stroke)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="m126 229 112 53"
        stroke="var(--primary)"
        strokeWidth="4"
        strokeLinecap="round"
        opacity={active ? "0.95" : "0.5"}
      />
      <path
        d="m126 248 72 34"
        stroke="var(--server-stroke)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m126 264 44 21"
        stroke="var(--server-stroke)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m390 263 64-32"
        stroke="var(--primary)"
        strokeWidth="4"
        strokeLinecap="round"
        opacity={active ? "0.9" : "0.4"}
      />
      <circle cx="466" cy="226" r="5" fill="var(--primary)" opacity={active ? "1" : "0.55"} />
      <circle cx="448" cy="235" r="3" fill="var(--server-stroke)" />
      <path
        d="m252 151 48-23 50 24-50 24-48-25Z"
        fill="var(--background)"
        fillOpacity="0.24"
        stroke="var(--server-stroke)"
        strokeWidth="1"
      />
    </g>
  );
}

export function ServerIllustration() {
  return (
    <svg
      className="server-illustration pointer-events-none absolute top-[54%] right-[10%] hidden w-32 -translate-y-1/2 md:block"
      viewBox="0 0 600 600" overflow="visible"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-labelledby="server-illustration-title"
    >
      <title id="server-illustration-title">An isometric stack of three connected servers</title>
      <defs>
        <linearGradient id="server-top-gradient" gradientUnits="userSpaceOnUse" x1="120" y1="110" x2="480" y2="280">
          <stop stopColor="var(--server-top-active)" />
          <stop offset="1" stopColor="var(--server-top)" />
        </linearGradient>
      </defs>
      <g stroke="var(--server-stroke)" strokeWidth="2" fill="none">
        {[-1, 1].map(side => <g key={side} transform={`translate(300 0) scale(${side} 1)`}>
          <path d="M120 205l180 -90h85l56 -28M180 310l145 -72 130 65h92M180 410l161 80h90l80 40M0 460l328 161" />
          {[[300,115],[325,238],[455,303],[341,490],[328,621]].map(([x,y]) =>
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="12" fill="var(--primary)" opacity=".13" />
              <circle r="4" fill="var(--primary)" />
            </g>
          )}
        </g>)}
      </g>
      <ellipse cx="300" cy="544" rx="218" ry="25" fill="var(--primary)" opacity="0.08" />
      <path
        d="M64 142h46M78 130v24M490 396h46M518 384v24"
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.5"
      />
      <circle cx="64" cy="142" r="4" fill="var(--primary)" />
      <circle cx="536" cy="396" r="4" fill="var(--primary)" />
      <ServerUnit offset={170} />
      <ServerUnit offset={85} />
      <ServerUnit offset={0} active />
    </svg>
  );
}
