import React, { useId } from 'react';

interface MiniShopPreloaderProps {
  fading?: boolean;
  loadingText?: string;
}

export const MiniShopPreloader: React.FC<MiniShopPreloaderProps> = ({
  fading = false,
  loadingText = 'กำลังโหลดร้าน Mini Shop...',
}) => {
  const rawId = useId();
  const safeUid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const puffyFillId = `msPuffyFill-${safeUid}`;
  const extrudeBlueId = `msExtrudeBlue-${safeUid}`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`minishop-preloader${fading ? ' ms-preloader-fading' : ''}`}
    >
      <div className="ms-stage">
        <div className="ms-ripple ms-r1" />
        <div className="ms-ripple ms-r2" />
        <div className="ms-badge">
          <div className="ms-gloss" />
          <svg viewBox="0 0 360 320" className="ms-logo-svg" aria-label="Mini Shop Logo">
            <defs>
              <linearGradient id={puffyFillId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="52%" stopColor="#DDF8FE" />
                <stop offset="100%" stopColor="#9BE5FA" />
              </linearGradient>
              <linearGradient id={extrudeBlueId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2BB5E8" />
                <stop offset="100%" stopColor="#0E88C7" />
              </linearGradient>
            </defs>
            <g className="ms-word-top">
              <text
                x="180"
                y="142"
                textAnchor="middle"
                className="ms-font"
                fontSize="104"
                fill={`url(#${extrudeBlueId})`}
                stroke={`url(#${extrudeBlueId})`}
                strokeWidth="18"
                strokeLinejoin="round"
                transform="translate(0,7)"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                className="ms-font"
                fontSize="104"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="13"
                strokeLinejoin="round"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                className="ms-font"
                fontSize="104"
                fill="#66D4F5"
                stroke="#45C3EC"
                strokeWidth="5"
                strokeLinejoin="round"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                className="ms-font"
                fontSize="104"
                fill={`url(#${puffyFillId})`}
              >
                Mini
              </text>
            </g>
            <g className="ms-word-bottom">
              <text
                x="180"
                y="246"
                textAnchor="middle"
                className="ms-font"
                fontSize="108"
                fill={`url(#${extrudeBlueId})`}
                stroke={`url(#${extrudeBlueId})`}
                strokeWidth="18"
                strokeLinejoin="round"
                transform="translate(0,7)"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                className="ms-font"
                fontSize="108"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="13"
                strokeLinejoin="round"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                className="ms-font"
                fontSize="108"
                fill="#66D4F5"
                stroke="#45C3EC"
                strokeWidth="5"
                strokeLinejoin="round"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                className="ms-font"
                fontSize="108"
                fill={`url(#${puffyFillId})`}
              >
                Shop
              </text>
            </g>
          </svg>
        </div>
      </div>
      <p className="ms-loading-text">{loadingText}</p>
    </div>
  );
};
