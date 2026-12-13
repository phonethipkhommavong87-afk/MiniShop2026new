import React, { useEffect, useId, useRef, useState } from 'react';

interface MiniShopPreloaderProps {
  fading?: boolean;
  loadingText?: string;
  logoSize?: number;
  dropletCount?: number;
  onComplete?: () => void;
}

type PieceVars = React.CSSProperties & {
  '--tx'?: string;
  '--ty'?: string;
  '--rot'?: string;
  '--delay'?: string;
  '--s-delay'?: string;
};

export const MiniShopPreloader: React.FC<MiniShopPreloaderProps> = ({
  fading = false,
  onComplete,
}) => {
  const rawId = useId();
  const safeUid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bevelFilterId = `msReactBevel-${safeUid}`;
  const badgeFilterId = `msReactBadge-${safeUid}`;
  const grad2027Id = `msReactGrad2027-${safeUid}`;

  const [percent, setPercent] = useState(0);
  const [hiding, setHiding] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let rafId = 0;
    let startTime: number | null = null;
    let finished = false;

    const tick = (ts: number) => {
      if (finished) return;
      if (startTime === null) startTime = ts;
      const ratio = Math.min(1, (ts - startTime) / 2200);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const nextPct = Math.min(100, Math.round(eased * 100));
      setPercent(nextPct);
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const hideTimer = window.setTimeout(() => {
      setPercent(100);
      setHiding(true);
    }, 2300);

    const doneTimer = window.setTimeout(() => {
      if (!finished) {
        finished = true;
        onCompleteRef.current?.();
      }
    }, 3000);

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(hideTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const isHidden = fading || hiding;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Mini Shop 2027"
      className={isHidden ? 'splash-hide' : ''}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        background:
          'radial-gradient(circle at center, #b9edf5 0%, #a5e4ee 58%, #91dae6 100%)',
        zIndex: 999999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding:
          'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',
        fontFamily: "'Noto Sans Lao', sans-serif",
        userSelect: 'none',
        transition:
          'opacity 0.7s ease-in-out, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
        opacity: isHidden ? 0 : 1,
        transform: isHidden ? 'translateY(-28px) scale(1.03)' : 'none',
        pointerEvents: isHidden ? 'none' : 'auto',
      }}
    >
      <div className="ms-magic-swirl" />

      <div className="ms-logo-svg-stage">
        <svg
          viewBox="0 0 420 340"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Mini Shop 2027 Logo"
        >
          <defs>
            <filter
              id={bevelFilterId}
              x="-60%"
              y="-60%"
              width="220%"
              height="220%"
            >
              <feMorphology
                in="SourceAlpha"
                operator="dilate"
                radius="3.2"
                result="whiteEdge"
              />
              <feFlood floodColor="#ffffff" result="whiteColor" />
              <feComposite
                in="whiteColor"
                in2="whiteEdge"
                operator="in"
                result="whiteOutline"
              />

              <feMorphology
                in="SourceAlpha"
                operator="dilate"
                radius="5.2"
                result="cyanEdge"
              />
              <feFlood floodColor="#35a7dc" result="cyanColor" />
              <feComposite
                in="cyanColor"
                in2="cyanEdge"
                operator="in"
                result="cyanOutline"
              />

              <feOffset
                in="cyanOutline"
                dx="0"
                dy="5.5"
                result="extrude3d"
              />
              <feFlood floodColor="#1176b0" result="deepBlue" />
              <feComposite
                in="deepBlue"
                in2="extrude3d"
                operator="in"
                result="blueExtrusion"
              />

              <feDropShadow
                in="blueExtrusion"
                dx="0"
                dy="5"
                stdDeviation="4"
                floodColor="#0a4f78"
                floodOpacity="0.28"
                result="softShadow"
              />

              <feMerge>
                <feMergeNode in="softShadow" />
                <feMergeNode in="blueExtrusion" />
                <feMergeNode in="cyanOutline" />
                <feMergeNode in="whiteOutline" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter
              id={badgeFilterId}
              x="-60%"
              y="-60%"
              width="220%"
              height="220%"
            >
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="2.5"
                floodColor="#1e293b"
                floodOpacity="0.22"
              />
            </filter>

            <linearGradient id={grad2027Id} x1="0%" y1="0%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#3b378c" />
              <stop offset="32%" stopColor="#8b297e" />
              <stop offset="65%" stopColor="#e54341" />
              <stop offset="100%" stopColor="#f7b932" />
            </linearGradient>
          </defs>

          {/* Row 1: Mini */}
          <g filter={`url(#${bevelFilterId})`}>
            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '-170px',
                  '--ty': '-140px',
                  '--rot': '-145deg',
                  '--delay': '0.05s',
                } as PieceVars
              }
            >
              <path
                d="M 66 155 C 74 128, 86 92, 92 80 C 96 72, 108 72, 111 82 L 121 119 L 145 83 C 151 74, 163 76, 162 88 C 160 112, 155 135, 154 148 C 153 156, 140 157, 139 148 C 140 134, 143 116, 145 104 L 123 137 C 118 144, 110 143, 108 135 L 99 103 C 93 120, 86 141, 80 157 C 76 165, 63 162, 66 155 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '-65px',
                  '--ty': '-185px',
                  '--rot': '120deg',
                  '--delay': '0.12s',
                } as PieceVars
              }
            >
              <ellipse
                cx="192"
                cy="84"
                rx="7.5"
                ry="9"
                transform="rotate(12 192 84)"
                fill="#bfeffc"
              />
              <path
                d="M 183 107 C 185 99, 198 100, 196 109 L 188 148 C 186 157, 173 155, 175 146 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '65px',
                  '--ty': '-175px',
                  '--rot': '-110deg',
                  '--delay': '0.18s',
                } as PieceVars
              }
            >
              <path
                d="M 214 107 C 216 99, 228 100, 227 108 L 225 115 C 233 104, 245 100, 255 103 C 265 106, 268 117, 265 130 L 260 149 C 258 157, 245 155, 247 146 L 251 128 C 253 120, 249 115, 243 115 C 235 115, 227 122, 224 133 L 220 149 C 218 157, 205 155, 207 146 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '160px',
                  '--ty': '-120px',
                  '--rot': '135deg',
                  '--delay': '0.24s',
                } as PieceVars
              }
            >
              <ellipse
                cx="295"
                cy="84"
                rx="7.5"
                ry="9"
                transform="rotate(12 295 84)"
                fill="#bfeffc"
              />
              <path
                d="M 286 107 C 288 99, 301 100, 299 109 L 291 148 C 289 157, 276 155, 278 146 Z"
                fill="#bfeffc"
              />
            </g>

            {/* Row 2: Shop */}
            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '-180px',
                  '--ty': '80px',
                  '--rot': '150deg',
                  '--delay': '0.10s',
                } as PieceVars
              }
            >
              <path
                d="M 122 187 C 125 174, 108 167, 92 170 C 74 173, 65 186, 69 199 C 73 211, 91 215, 102 221 C 110 225, 111 234, 102 238 C 92 242, 79 237, 76 229 C 73 222, 60 226, 63 236 C 68 250, 88 256, 106 251 C 124 246, 131 231, 126 218 C 121 206, 104 201, 93 196 C 85 192, 84 184, 93 182 C 101 180, 109 184, 110 190 C 112 196, 120 194, 122 187 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '-105px',
                  '--ty': '165px',
                  '--rot': '-135deg',
                  '--delay': '0.16s',
                } as PieceVars
              }
            >
              <path
                d="M 148 175 C 150 166, 163 168, 161 177 L 154 209 C 162 200, 174 197, 183 200 C 192 203, 195 213, 192 225 L 187 245 C 185 253, 172 251, 174 242 L 178 224 C 180 216, 176 211, 170 211 C 162 211, 155 218, 152 228 L 148 245 C 146 253, 133 251, 135 242 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '40px',
                  '--ty': '180px',
                  '--rot': '125deg',
                  '--delay': '0.22s',
                } as PieceVars
              }
            >
              <path
                fillRule="evenodd"
                d="M 234 198 C 251 198, 263 210, 261 226 C 259 242, 245 253, 228 253 C 211 253, 199 241, 201 225 C 203 209, 217 198, 234 198 Z M 232 211 C 223 211, 216 217, 215 225 C 214 233, 220 240, 229 240 C 238 240, 245 234, 246 226 C 247 218, 241 211, 232 211 Z"
                fill="#bfeffc"
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '160px',
                  '--ty': '145px',
                  '--rot': '-140deg',
                  '--delay': '0.28s',
                } as PieceVars
              }
            >
              <path
                fillRule="evenodd"
                d="M 277 205 C 279 197, 291 198, 290 206 L 289 210 C 295 202, 304 198, 314 199 C 329 200, 339 212, 337 227 C 335 243, 321 253, 306 253 C 297 253, 290 249, 285 243 L 279 272 C 277 281, 264 279, 266 270 Z M 308 212 C 299 212, 292 218, 291 226 C 290 234, 296 240, 305 240 C 314 240, 321 234, 322 226 C 323 218, 317 212, 308 212 Z"
                fill="#bfeffc"
              />
            </g>
          </g>

          {/* Top-right tilted 2027 */}
          <g
            filter={`url(#${badgeFilterId})`}
            transform="translate(278, 18) rotate(38)"
          >
            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '140px',
                  '--ty': '-160px',
                  '--rot': '140deg',
                  '--delay': '0.25s',
                } as PieceVars
              }
            >
              <path
                d="M 4 14 C 12 3, 29 2, 38 11 C 47 20, 45 34, 34 42 L 19 52 L 44 52 L 44 64 L 2 64 L 2 53 L 24 36 C 30 31, 31 24, 26 19 C 21 15, 14 16, 10 22 Z"
                fill={`url(#${grad2027Id})`}
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '180px',
                  '--ty': '-90px',
                  '--rot': '-120deg',
                  '--delay': '0.32s',
                } as PieceVars
              }
            >
              <circle cx="66" cy="36" r="18" fill={`url(#${grad2027Id})`} />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '160px',
                  '--ty': '40px',
                  '--rot': '160deg',
                  '--delay': '0.38s',
                } as PieceVars
              }
            >
              <path
                d="M 92 14 C 100 3, 117 2, 126 11 C 135 20, 133 34, 122 42 L 107 52 L 132 52 L 132 64 L 90 64 L 90 53 L 112 36 C 118 31, 119 24, 114 19 C 109 15, 102 16, 98 22 Z"
                fill={`url(#${grad2027Id})`}
              />
            </g>

            <g
              className="ms-svg-piece"
              style={
                {
                  '--tx': '120px',
                  '--ty': '130px',
                  '--rot': '-150deg',
                  '--delay': '0.45s',
                } as PieceVars
              }
            >
              <path
                d="M 140 8 L 180 8 L 180 19 L 156 64 L 142 64 L 164 20 L 140 20 Z"
                fill={`url(#${grad2027Id})`}
              />
            </g>
          </g>
        </svg>

        <span
          className="ms-sparkle"
          style={{ top: '18px', left: '24px', '--s-delay': '1.15s' } as PieceVars}
        />
        <span
          className="ms-sparkle"
          style={{ top: '-6px', right: '75px', '--s-delay': '1.3s' } as PieceVars}
        />
        <span
          className="ms-sparkle"
          style={{ bottom: '24px', left: '32px', '--s-delay': '1.25s' } as PieceVars}
        />
        <span
          className="ms-sparkle"
          style={{ bottom: '28px', right: '22px', '--s-delay': '1.4s' } as PieceVars}
        />
      </div>

      <div className="ms-loader-container">
        <div className="ms-loader-text">
          {percent >= 100
            ? 'ດາວໂຫຼດສຳເລັດ... 100%'
            : `ກຳລັງດາວໂຫຼດຂໍ້ມູນ... ${percent}%`}
        </div>
        <div className="ms-progress-track">
          <div className="ms-progress-fill" />
        </div>
      </div>
    </div>
  );
};
