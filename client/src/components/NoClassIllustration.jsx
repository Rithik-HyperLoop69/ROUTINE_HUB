import React from 'react';

export default function NoClassIllustration() {
  return (
    <div className="relative max-w-sm mx-auto select-none">
      <svg
        viewBox="0 0 420 320"
        className="w-full h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="lampGlowGrad" cx="50%" cy="0%" r="85%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#10b981" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#070d12" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bgAuraGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.14" />
            <stop offset="70%" stopColor="#0d1b24" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#070d12" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sofaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#172a38" />
            <stop offset="100%" stopColor="#0f1d27" />
          </linearGradient>
        </defs>

        {/* Soft Blended Background Aura */}
        <ellipse cx="210" cy="175" rx="185" ry="125" fill="url(#bgAuraGrad)" />

        {/* Window (Night Sky + Stars + Subtle Curtains) */}
        <g opacity="0.9">
          <rect x="220" y="34" width="112" height="145" rx="6" fill="#09131b" stroke="#1e3545" strokeWidth="2" />
          {/* Night stars & crescent */}
          <circle cx="255" cy="64" r="1.5" fill="#6ee7b7" opacity="0.8" />
          <circle cx="295" cy="54" r="1.2" fill="#fcd34d" opacity="0.7" />
          <circle cx="305" cy="84" r="1.5" fill="#6ee7b7" opacity="0.6" />
          <path d="M276 62 A10 10 0 1 0 288 74 A8 8 0 1 1 276 62 Z" fill="#fcd34d" opacity="0.75" />
          {/* Window panes */}
          <line x1="276" y1="34" x2="276" y2="179" stroke="#1e3545" strokeWidth="2" />
          <line x1="220" y1="106" x2="332" y2="106" stroke="#1e3545" strokeWidth="2" />
          {/* Curtains */}
          <path d="M216 32 L248 32 L240 179 L216 179 Z" fill="#132634" stroke="#1f3b4d" strokeWidth="1" />
          <path d="M304 32 L336 32 L336 179 L312 179 Z" fill="#132634" stroke="#1f3b4d" strokeWidth="1" />
        </g>

        {/* Framed Wall Art */}
        <g opacity="0.7">
          <rect x="82" y="48" width="38" height="48" rx="3" fill="#0b1720" stroke="#1f3a4a" strokeWidth="2" />
          <rect x="92" y="59" width="10" height="22" rx="1" fill="#10b981" fillOpacity="0.25" />
          <rect x="98" y="68" width="14" height="16" rx="1" stroke="#34d399" strokeOpacity="0.35" strokeWidth="1" />

          <rect x="132" y="88" width="36" height="44" rx="3" fill="#0b1720" stroke="#1f3a4a" strokeWidth="2" />
          <rect x="142" y="98" width="10" height="18" rx="1" fill="#06b6d4" fillOpacity="0.22" />
          <circle cx="154" cy="116" r="5" stroke="#34d399" strokeOpacity="0.35" strokeWidth="1" />
        </g>

        {/* Hanging Plants (Swaying) */}
        <g className="svg-plant-sway">
          <line x1="364" y1="14" x2="364" y2="48" stroke="#2c4a5c" strokeWidth="1.5" />
          <line x1="364" y1="28" x2="350" y2="48" stroke="#2c4a5c" strokeWidth="1" />
          <line x1="364" y1="28" x2="378" y2="48" stroke="#2c4a5c" strokeWidth="1" />
          <path d="M348 48 L380 48 L375 74 L353 74 Z" fill="#059669" />
          <path d="M350 48 Q340 62 344 82" stroke="#34d399" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M378 48 Q388 64 382 86" stroke="#10b981" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="344" cy="64" r="3" fill="#34d399" />
          <circle cx="342" cy="76" r="2.5" fill="#10b981" />
          <circle cx="384" cy="66" r="3" fill="#34d399" />
          <circle cx="382" cy="80" r="2.5" fill="#10b981" />
        </g>

        <g className="svg-plant-sway-slow">
          <line x1="364" y1="74" x2="364" y2="112" stroke="#2c4a5c" strokeWidth="1.5" />
          <line x1="364" y1="92" x2="348" y2="112" stroke="#2c4a5c" strokeWidth="1" />
          <line x1="364" y1="92" x2="380" y2="112" stroke="#2c4a5c" strokeWidth="1" />
          <path d="M346 112 L382 112 L376 142 L352 142 Z" fill="#047857" />
          <path d="M348 112 Q336 132 342 156" stroke="#34d399" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M380 112 Q392 132 386 154" stroke="#10b981" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="340" cy="130" r="3" fill="#34d399" />
          <circle cx="342" cy="148" r="2.5" fill="#10b981" />
          <circle cx="388" cy="134" r="3" fill="#34d399" />
          <circle cx="385" cy="148" r="2.5" fill="#10b981" />
        </g>

        {/* Floor Lamp + Warm Glow */}
        <polygon points="56,118 92,118 118,225 30,225" fill="url(#lampGlowGrad)" className="svg-lamp-glow" />
        <line x1="74" y1="118" x2="74" y2="278" stroke="#334e61" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="54" y="276" width="40" height="4" rx="2" fill="#334e61" />
        <path d="M62 72 L86 72 L98 118 L50 118 Z" fill="#059669" stroke="#34d399" strokeOpacity="0.4" strokeWidth="1" />
        <circle cx="68" cy="88" r="1.3" fill="#a7f3d0" />
        <circle cx="79" cy="94" r="1.3" fill="#a7f3d0" />
        <circle cx="64" cy="105" r="1.3" fill="#a7f3d0" />
        <circle cx="84" cy="107" r="1.3" fill="#a7f3d0" />

        {/* Floor Line */}
        <line x1="42" y1="280" x2="386" y2="280" stroke="#1e3545" strokeWidth="2" strokeLinecap="round" />

        {/* Sofa */}
        <g>
          {/* Legs */}
          <path d="M88 258 L98 258 L93 280 L84 280 Z" fill="#1e3545" />
          <path d="M322 258 L332 258 L336 280 L327 280 Z" fill="#1e3545" />
          {/* Sofa back & base */}
          <rect x="74" y="196" width="272" height="56" rx="10" fill="url(#sofaGrad)" stroke="#244256" strokeWidth="1.5" />
          <rect x="70" y="250" width="280" height="8" rx="3" fill="#1e3545" />
          {/* Cushion */}
          <path d="M86 198 Q106 184 126 200 L118 232 L82 228 Z" fill="#10b981" fillOpacity="0.28" stroke="#34d399" strokeOpacity="0.4" strokeWidth="1.2" />
        </g>

        {/* Relaxing Person */}
        <g>
          {/* Legs & Green Socks */}
          <path d="M138 205 Q175 182 225 188 L312 198 L308 214 L218 210 L165 232 Z" fill="#1f3442" />
          <path d="M138 205 L168 230 L146 256 L132 250 Z" fill="#182b37" />
          {/* Socks */}
          <path d="M306 196 L338 198 Q346 202 342 209 L304 214 Z" fill="#10b981" />
          <path d="M134 248 L148 254 L132 272 Q125 274 124 266 Z" fill="#10b981" />

          {/* Torso (Emerald Sweater) */}
          <path d="M118 158 Q144 148 164 166 L172 208 L126 212 Q108 190 118 158 Z" fill="#059669" />

          {/* Head */}
          <circle cx="136" cy="134" r="14" fill="#ea7b62" />
          {/* Hair */}
          <path d="M122 132 Q120 116 138 116 Q150 116 148 128 Q138 124 122 132 Z" fill="#0f172a" />
          {/* Closed peaceful eyes */}
          <path d="M137 132 Q139 134 141 132" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M144 132 Q146 134 148 132" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />

          {/* Arm holding mug */}
          <path d="M122 172 Q124 196 154 194 L166 192 L166 182 L142 184 Q134 178 134 168 Z" fill="#047857" />
          <ellipse cx="169" cy="187" rx="8" ry="6" fill="#ea7b62" />

          {/* Other resting arm */}
          <path d="M164 170 L205 174 L212 184 L168 182 Z" fill="#059669" />
          <ellipse cx="215" cy="180" rx="10" ry="6" fill="#ea7b62" />

          {/* Coffee Mug */}
          <path d="M168 172 L192 172 L189 194 Q180 198 171 194 Z" fill="#e2e8f0" />
          <path d="M191 176 Q199 176 199 183 Q199 190 190 190" stroke="#e2e8f0" strokeWidth="2.5" fill="none" />
          <circle cx="176" cy="180" r="1.4" fill="#10b981" />
          <circle cx="183" cy="185" r="1.4" fill="#10b981" />

          {/* Animated Steam Wisps */}
          <path
            d="M176 168 Q172 158 178 148 Q182 140 176 132"
            stroke="#a7f3d0"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            className="svg-steam-1"
          />
          <path
            d="M184 166 Q189 156 183 146 Q179 138 185 130"
            stroke="#6ee7b7"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            className="svg-steam-2"
          />
        </g>

        {/* Sleeping Green Dog Under Sofa */}
        <g className="svg-dog-breathe">
          {/* Body */}
          <path d="M276 280 Q278 250 314 252 Q346 254 348 280 Z" fill="#059669" />
          {/* Tail */}
          <path d="M346 264 Q358 268 354 280" stroke="#047857" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Head */}
          <ellipse cx="272" cy="272" rx="15" ry="11" fill="#10b981" />
          {/* Ear */}
          <path d="M276 262 Q290 264 288 278 Q278 280 274 270 Z" fill="#047857" />
          {/* Nose & closed eye */}
          <circle cx="257" cy="271" r="2.5" fill="#0f172a" />
          <path d="M265 269 Q268 271 271 269" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}
