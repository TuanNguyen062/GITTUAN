import React from 'react';

interface StoryboardSvgProps {
  variant: string;
  shotNumber?: number;
  label?: string;
}

export const StoryboardVectorCard: React.FC<StoryboardSvgProps> = ({ variant }) => {
  return (
    <svg
      viewBox="0 0 320 180"
      className="h-full w-full bg-[#09182c]"
      role="img"
      aria-label={`Minh họa khung hình ${variant}`}
    >
      <defs>
        <linearGradient id="skyDawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#081528" />
          <stop offset="100%" stopColor="#122b45" />
        </linearGradient>
        <linearGradient id="stageBeam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#00F5FF" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#skyDawn)" />

      {(variant === 'city_wide' || variant === 'city_fly' || variant === 'hq_low') && (
        <g>
          <circle cx="235" cy="46" r="24" fill="#d49e58" opacity="0.88" />
          {[16, 46, 82, 122, 198, 240, 278].map((x, idx) => {
            const h = [70, 96, 58, 124, 62, 108, 78][idx];
            const w = idx === 3 ? 58 : 26;
            const y = 166 - h;
            return (
              <g key={x}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={idx === 3 ? '#17324b' : '#10243a'}
                  stroke={idx === 3 ? '#00F5FF' : '#264461'}
                  strokeWidth={idx === 3 ? '2' : '1'}
                />
                {idx === 3 &&
                  [0, 1, 2, 3, 4, 5, 6].map((f) => (
                    <line
                      key={f}
                      x1={x + 6}
                      y1={y + 12 + f * 15}
                      x2={x + w - 6}
                      y2={y + 12 + f * 15}
                      stroke="#e9c78c"
                      strokeWidth="2.5"
                    />
                  ))}
              </g>
            );
          })}
          {variant === 'city_fly' && (
            <path d="M 24 38 L 128 84" stroke="#00F5FF" strokeWidth="2.5" strokeDasharray="5 4" />
          )}
          <line x1="0" y1="166" x2="320" y2="166" stroke="#00F5FF" strokeWidth="2" />
        </g>
      )}

      {(variant === 'lobby_doors' || variant === 'lobby_staff') && (
        <g>
          <line x1="160" y1="0" x2="30" y2="180" stroke="#1e3c5c" strokeWidth="1" />
          <line x1="160" y1="0" x2="290" y2="180" stroke="#1e3c5c" strokeWidth="1" />
          <rect x="108" y="26" width="104" height="134" fill="#0d233a" stroke="#00F5FF" strokeWidth="1.5" />
          <line x1="160" y1="26" x2="160" y2="160" stroke="#00F5FF" strokeWidth="1" />
          {(variant === 'lobby_staff' ? [78, 122, 160, 198, 242] : [62, 258]).map((cx, i) => (
            <g key={cx}>
              <circle cx={cx} cy={104 + (i % 2) * 8} r="10" fill="#c79e7a" />
              <path d={`M ${cx - 14} 166 L ${cx - 9} 120 L ${cx + 9} 120 L ${cx + 14} 166 Z`} fill="#204365" />
            </g>
          ))}
        </g>
      )}

      {(variant === 'seven_floors' || variant === 'console_activate') && (
        <g>
          <rect x="64" y="24" width="192" height="132" rx="4" fill="#0e2238" stroke="#00F5FF" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect
              key={i}
              x="82"
              y={38 + i * 16}
              width={i === 4 ? 120 : 156}
              height="8"
              rx="2"
              fill={variant === 'console_activate' && i >= 4 ? '#00F5FF' : '#266185'}
            />
          ))}
          {variant === 'console_activate' && <circle cx="194" cy="116" r="14" fill="#00F5FF" opacity="0.85" />}
        </g>
      )}

      {(variant === 'boardroom_wide' || variant === 'planet_hologram' || variant === 'planet_glitch') && (
        <g>
          <circle
            cx="160"
            cy="88"
            r="46"
            fill="#0d2e47"
            stroke={variant === 'planet_glitch' ? '#f59e0b' : '#00F5FF'}
            strokeWidth="2"
          />
          <ellipse
            cx="160"
            cy="88"
            rx="46"
            ry="18"
            fill="none"
            stroke={variant === 'planet_glitch' ? '#f59e0b' : '#00F5FF'}
            strokeWidth="1.2"
          />
          <ellipse
            cx="160"
            cy="88"
            rx="18"
            ry="46"
            fill="none"
            stroke={variant === 'planet_glitch' ? '#f59e0b' : '#00F5FF'}
            strokeWidth="1.2"
          />
          {variant === 'planet_glitch' && (
            <g fill="#f59e0b" opacity="0.85">
              <rect x="108" y="64" width="96" height="4" />
              <rect x="122" y="92" width="100" height="4" />
              <rect x="114" y="112" width="76" height="4" />
            </g>
          )}
          {variant === 'boardroom_wide' && (
            <g>
              <rect x="26" y="136" width="268" height="24" rx="8" fill="#132c45" />
              <circle cx="52" cy="108" r="10" fill="#c79e7a" />
              <circle cx="268" cy="108" r="10" fill="#c79e7a" />
            </g>
          )}
        </g>
      )}

      {(variant === 'char_chairman' || variant === 'char_director' || variant === 'char_gialinh') && (
        <g>
          <circle cx="160" cy="64" r="24" fill="#cfa27d" />
          <path
            d="M 102 180 L 118 96 L 202 96 L 218 180 Z"
            fill={
              variant === 'char_chairman'
                ? '#151c28'
                : variant === 'char_director'
                  ? '#1a3656'
                  : '#eef4fa'
            }
          />
          {variant === 'char_chairman' && (
            <line x1="162" y1="100" x2="178" y2="144" stroke="#e9c78c" strokeWidth="3.5" />
          )}
          {variant === 'char_director' && (
            <line x1="160" y1="98" x2="160" y2="178" stroke="#00F5FF" strokeWidth="2.5" />
          )}
          {variant === 'char_gialinh' && (
            <rect x="150" y="98" width="20" height="82" fill="#1b2636" />
          )}
        </g>
      )}

      {(variant === 'dev_code' || variant === 'dev_char3d' || variant === 'dev_audio' || variant === 'amber_warning') && (
        <g>
          <rect
            x="48"
            y="28"
            width="224"
            height="120"
            rx="4"
            fill="#0d2238"
            stroke={variant === 'amber_warning' ? '#f59e0b' : '#00F5FF'}
            strokeWidth="1.5"
          />
          {variant === 'dev_audio' ? (
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
              const h = 18 + ((i * 23) % 58);
              return (
                <rect
                  key={i}
                  x={72 + i * 15}
                  y={88 - h / 2}
                  width="6"
                  height={h}
                  rx="2"
                  fill="#00F5FF"
                />
              );
            })
          ) : (
            [0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x="68"
                y={48 + i * 18}
                width={variant === 'amber_warning' ? 140 - i * 16 : 168 - (i % 2) * 38}
                height="8"
                rx="2"
                fill={variant === 'amber_warning' ? '#f59e0b' : '#2ea9c7'}
              />
            ))
          )}
        </g>
      )}

      {(variant === 'team_wide' || variant === 'hologram_call') && (
        <g>
          {variant === 'hologram_call' ? (
            <g>
              <circle cx="90" cy="72" r="20" fill="#cfa27d" />
              <path d="M 48 176 L 60 100 L 120 100 L 132 176 Z" fill="#e8eff7" />
              <rect x="174" y="34" width="110" height="124" rx="6" fill="#0d2c44" stroke="#00F5FF" strokeWidth="1.5" />
              <circle cx="229" cy="78" r="18" fill="#00F5FF" opacity="0.8" />
              <path d="M 196 154 L 206 106 L 252 106 L 262 154 Z" fill="#00F5FF" opacity="0.45" />
            </g>
          ) : (
            [52, 104, 160, 216, 268].map((x, idx) => (
              <g key={x}>
                <line x1={x} y1="98" x2="160" y2="18" stroke="#1e4363" strokeWidth="1" />
                <circle cx={x} cy={104 + (idx % 2) * 6} r="10" fill="#cfa27d" />
                <path d={`M ${x - 14} 170 L ${x - 10} 122 L ${x + 10} 122 L ${x + 14} 170 Z`} fill="#204365" />
              </g>
            ))
          )}
        </g>
      )}

      {variant === 'virtual_world' && (
        <g>
          <polygon points="0,168 62,72 132,168" fill="#18515c" />
          <polygon points="102,168 184,54 274,168" fill="#1e6873" />
          <circle cx="242" cy="48" r="22" fill="#e9c78c" />
          {[148, 166, 184, 202].map((x, i) => (
            <rect key={x} x={x} y={108 - i * 8} width="10" height={60 + i * 8} fill="#72d6cf" />
          ))}
        </g>
      )}

      {(variant === 'stage_wide' || variant === 'stage_audience' || variant === 'dance_group') && (
        <g>
          <rect x="26" y="20" width="268" height="122" rx="4" fill="#18123a" stroke="#A855F7" strokeWidth="2" />
          <polygon points="36,24 140,140 160,140" fill="url(#stageBeam)" />
          <polygon points="284,24 180,140 160,140" fill="url(#stageBeam)" />
          <circle cx="160" cy="64" r="24" fill="#0d2e47" stroke="#00F5FF" strokeWidth="3" />
          {variant === 'dance_group' &&
            [68, 114, 160, 206, 252].map((x) => (
              <g key={x} stroke="#d4b3ff" strokeWidth="2.5" strokeLinecap="round">
                <circle cx={x} cy="96" r="7" fill="#cfa27d" stroke="none" />
                <line x1={x} y1="104" x2={x} y2="128" />
                <line x1={x - 14} y1="96" x2={x + 14} y2="96" />
                <line x1={x} y1="128" x2={x - 9} y2="146" />
                <line x1={x} y1="128" x2={x + 9} y2="146" />
              </g>
            ))}
          {variant === 'stage_audience' &&
            Array.from({ length: 10 }).map((_, idx) => (
              <circle key={idx} cx={40 + idx * 26} cy="158" r="9" fill="#3b4d6b" />
            ))}
        </g>
      )}

      {variant === 'fade_black' && <rect width="320" height="180" fill="#05080f" />}

      {variant === 'title_card' && (
        <g>
          <rect width="320" height="180" fill="#071222" />
          <text
            x="160"
            y="72"
            textAnchor="middle"
            fill="#00F5FF"
            fontSize="36"
            fontWeight="700"
            fontFamily="Outfit, sans-serif"
          >
            N
          </text>
          <text
            x="160"
            y="108"
            textAnchor="middle"
            fill="#EAF6FF"
            fontSize="20"
            fontWeight="700"
            fontFamily="Outfit, sans-serif"
          >
            NEXUS
          </text>
          <text
            x="160"
            y="128"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="10"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            THE FUTURE · NHÓM 21
          </text>
        </g>
      )}
    </svg>
  );
};
