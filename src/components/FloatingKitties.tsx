interface KittyFaceProps {
  className?: string;
  bowColor?: string;
}

function KittyFaceSvg({ className, bowColor = '#e63b60' }: KittyFaceProps) {
  return (
    <svg
      viewBox="0 0 120 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left & Right Whiskers */}
      <path
        d="M8 54L26 57M6 65L25 65M10 76L27 72"
        stroke="#1d2c42"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M112 54L94 57M114 65L95 65M110 76L93 72"
        stroke="#1d2c42"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Head & Ears Silhouette */}
      <path
        d="M28 40C25 26 27 14 34 11C41 8 50 18 54 25C58 24.4 62 24.4 66 25C70 18 79 8 86 11C93 14 95 26 92 40C99 47 103 56 102 66C100 84 82 95 60 95C38 95 20 84 18 66C17 56 21 47 28 40Z"
        fill="#f8fbff"
        stroke="#1d2c42"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />

      {/* Eyes */}
      <ellipse cx="42" cy="61" rx="4.2" ry="5.2" fill="#1d2c42" />
      <ellipse cx="78" cy="61" rx="4.2" ry="5.2" fill="#1d2c42" />

      {/* Nose */}
      <ellipse cx="60" cy="68.5" rx="5.2" ry="3.7" fill="#f5c542" stroke="#1d2c42" strokeWidth="2.4" />

      {/* Iconic Bow on right ear */}
      <g transform="translate(76 23) rotate(18)">
        <ellipse
          cx="-11"
          cy="0"
          rx="10"
          ry="7.5"
          fill={bowColor}
          stroke="#1d2c42"
          strokeWidth="3"
        />
        <ellipse
          cx="11"
          cy="0"
          rx="10"
          ry="7.5"
          fill={bowColor}
          stroke="#1d2c42"
          strokeWidth="3"
        />
        <circle cx="-6" cy="0" r="2.2" fill="#1d2c42" opacity="0.22" />
        <circle cx="6" cy="0" r="2.2" fill="#1d2c42" opacity="0.22" />
        <circle cx="0" cy="0" r="5.5" fill={bowColor} stroke="#1d2c42" strokeWidth="3" />
      </g>
    </svg>
  );
}

export default function FloatingKitties() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
    >
      <div className="kitty-lane-1 absolute left-0 top-[15%] opacity-55">
        <KittyFaceSvg
          bowColor="#e63b60"
          className="h-12 w-14 sm:h-16 sm:w-[4.6rem] drop-shadow-[0_10px_22px_rgba(6,16,32,0.55)]"
        />
      </div>

      <div className="kitty-lane-2 absolute left-0 top-[42%] opacity-40">
        <KittyFaceSvg
          bowColor="#f26b8a"
          className="h-10 w-12 sm:h-12 sm:w-14 drop-shadow-[0_10px_20px_rgba(6,16,32,0.5)]"
        />
      </div>

      <div className="kitty-lane-3 absolute left-0 top-[72%] opacity-50">
        <KittyFaceSvg
          bowColor="#e63b60"
          className="h-11 w-13 sm:h-14 sm:w-16 drop-shadow-[0_10px_22px_rgba(6,16,32,0.55)]"
        />
      </div>

      <div className="kitty-lane-4 absolute left-0 top-[85%] opacity-35">
        <KittyFaceSvg
          bowColor="#f472b6"
          className="h-9 w-11 sm:h-11 sm:w-13 drop-shadow-[0_8px_18px_rgba(6,16,32,0.45)]"
        />
      </div>
    </div>
  );
}
