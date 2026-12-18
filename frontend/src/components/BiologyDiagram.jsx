import React from 'react';

/**
 * Interactive anatomical cross-section diagram of human skin.
 * Clicking any layer or biological structure selects the corresponding topic.
 */
export default function BiologyDiagram({
  selectedTopicId,
  highlightedTopicIds = [],
  onSelectTopic,
  title = 'Interactive Cutaneous Cross-Section',
  subtitle = 'Click any anatomical layer or cellular structure to inspect its biology',
}) {
  const isSelected = (id) =>
    selectedTopicId === id ||
    (Array.isArray(highlightedTopicIds) && highlightedTopicIds.includes(id));

  const clickableProps = (id, label) => ({
    onClick: () => onSelectTopic(id),
    role: 'button',
    tabIndex: 0,
    'aria-label': `Explore ${label}`,
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectTopic(id);
      }
    },
    style: { cursor: 'pointer', transition: 'all 0.25s ease' },
  });

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <strong style={{ fontSize: '1rem' }}>{title}</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {subtitle}
          </div>
        </div>
        <span className="badge badge-sage">9 Interactive Structures</span>
      </div>

      <svg
        viewBox="0 0 760 410"
        width="100%"
        style={{
          display: 'block',
          borderRadius: 14,
          background: '#FAFBF8',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <defs>
          <linearGradient id="epidermisGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6D5B8" />
            <stop offset="100%" stopColor="#D6B994" />
          </linearGradient>
          <linearGradient id="dermisGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2D7CE" />
            <stop offset="100%" stopColor="#E7BEB3" />
          </linearGradient>
          <linearGradient id="hypodermisGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7E6B7" />
            <stop offset="100%" stopColor="#EED48E" />
          </linearGradient>
        </defs>

        {/* Left Layer Brackets */}
        <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fill="#24342C">
          <text x="16" y="64" fontWeight="700">Skin Barrier</text>
          <text x="16" y="114" fontWeight="700">Epidermis</text>
          <text x="16" y="218" fontWeight="700">Dermis</text>
          <text x="16" y="348" fontWeight="700">Hypodermis</text>
        </g>

        {/* 1. Hypodermis (Subcutaneous Adipose Layer) */}
        <g {...clickableProps('hypodermis', 'Hypodermis')}>
          <rect
            x="115"
            y="296"
            width="620"
            height="94"
            rx="10"
            fill="url(#hypodermisGrad)"
            stroke={isSelected('hypodermis') ? '#527B69' : '#D5B870'}
            strokeWidth={isSelected('hypodermis') ? 3.5 : 1.2}
          />
          {/* Adipocyte lobules */}
          {[148, 195, 242, 290, 395, 445, 495, 550, 605, 660, 705].map((cx, i) => (
            <g key={cx}>
              <circle cx={cx} cy={330 + (i % 2) * 18} r="18" fill="#FCEFC7" stroke="#DFC378" strokeWidth="1.2" />
              <circle cx={cx + 18} cy={362 - (i % 2) * 14} r="15" fill="#FCEFC7" stroke="#DFC378" strokeWidth="1.2" />
            </g>
          ))}
        </g>

        {/* 2. Dermis */}
        <g {...clickableProps('dermis', 'Dermis')}>
          <rect
            x="115"
            y="148"
            width="620"
            height="148"
            fill="url(#dermisGrad)"
            stroke={isSelected('dermis') ? '#527B69' : '#D8ACA0'}
            strokeWidth={isSelected('dermis') ? 3.5 : 1.2}
          />
          {/* Collagen & Elastin Matrix Fibers */}
          <path
            d="M135 186 Q 210 172 280 190 T 430 185 T 590 192 T 715 182"
            fill="none"
            stroke="#C9968A"
            strokeWidth="1.8"
            strokeDasharray="6 4"
            opacity="0.7"
          />
          <path
            d="M135 256 Q 230 272 320 250 T 520 264 T 715 252"
            fill="none"
            stroke="#C9968A"
            strokeWidth="1.8"
            opacity="0.6"
          />
        </g>

        {/* 3. Epidermis */}
        <g {...clickableProps('epidermis', 'Epidermis')}>
          <path
            d="M115 72 L735 72 L735 148 Q690 160 645 148 Q600 136 555 148 Q510 160 465 148 Q420 136 375 148 Q330 160 285 148 Q240 136 195 148 Q155 158 115 148 Z"
            fill="url(#epidermisGrad)"
            stroke={isSelected('epidermis') ? '#527B69' : '#B9986E'}
            strokeWidth={isSelected('epidermis') ? 3.5 : 1.4}
          />
        </g>

        {/* 4. Skin Barrier (Stratum Corneum & Acid Mantle) */}
        <g {...clickableProps('skin-barrier', 'Skin Barrier')}>
          <rect
            x="115"
            y="48"
            width="620"
            height="24"
            rx="6"
            fill="#EDE1CB"
            stroke={isSelected('skin-barrier') ? '#527B69' : '#B8A27E'}
            strokeWidth={isSelected('skin-barrier') ? 3.5 : 1.4}
          />
          {/* Brick-and-mortar corneocyte lines */}
          {[140, 190, 240, 290, 395, 445, 495, 545, 595, 645, 695].map((x) => (
            <rect key={x} x={x} y="53" width="38" height="14" rx="3" fill="#F8F1E3" stroke="#CBB795" strokeWidth="1" />
          ))}
        </g>

        {/* 5. Hair Follicle & Shaft */}
        <g {...clickableProps('hair-follicles', 'Hair Follicles')}>
          {/* Follicular invagination */}
          <path
            d="M332 48 L332 246 Q332 282 352 282 Q372 282 372 246 L372 48"
            fill="#C79F74"
            stroke={isSelected('hair-follicles') ? '#527B69' : '#8E6B47'}
            strokeWidth={isSelected('hair-follicles') ? 3.5 : 1.8}
          />
          {/* Hair shaft extending above surface */}
          <path
            d="M347 264 L344 14 L359 14 L357 264 Z"
            fill="#3B312A"
          />
          {/* Dermal papilla bulb */}
          <ellipse cx="352" cy="272" rx="11" ry="8" fill="#D58A82" />
        </g>

        {/* 6. Sebaceous Gland (attached to hair follicle) */}
        <g {...clickableProps('sebaceous-glands', 'Sebaceous Glands')}>
          <path
            d="M370 164 C 402 150, 434 166, 428 194 C 424 214, 394 218, 372 200 Z"
            fill="#F4D57E"
            stroke={isSelected('sebaceous-glands') ? '#527B69' : '#BD9B3E'}
            strokeWidth={isSelected('sebaceous-glands') ? 3.5 : 1.6}
          />
          <circle cx="394" cy="182" r="6" fill="#FCE8A6" />
          <circle cx="408" cy="190" r="5" fill="#FCE8A6" />
          <circle cx="398" cy="196" r="5" fill="#FCE8A6" />
        </g>

        {/* 7. Melanocytes (Basal dendritic pigment cells) */}
        <g {...clickableProps('melanocytes', 'Melanocytes')}>
          <g transform="translate(215, 138)">
            <path
              d="M0 -18 L4 -5 L18 -14 L7 0 L18 10 L3 6 L-4 14 L-6 4 L-18 8 L-8 -2 L-16 -14 L-3 -6 Z"
              fill="#6C493A"
              stroke={isSelected('melanocytes') ? '#527B69' : '#3E271E'}
              strokeWidth={isSelected('melanocytes') ? 3 : 1.4}
            />
            <circle cx="0" cy="0" r="5" fill="#3E271E" />
          </g>
          <text x="180" y="170" fontSize="11" fontWeight="600" fill="#4A3228" fontFamily="Plus Jakarta Sans, sans-serif">
            Melanocyte
          </text>
        </g>

        {/* 8. Melanin Granules (Supranuclear keratinocyte pigment caps) */}
        <g {...clickableProps('melanin', 'Melanin')}>
          <rect
            x="456"
            y="84"
            width="82"
            height="48"
            rx="10"
            fill="rgba(108, 73, 58, 0.14)"
            stroke={isSelected('melanin') ? '#527B69' : '#8A6351'}
            strokeWidth={isSelected('melanin') ? 3 : 1.4}
          />
          {[
            [474, 100], [484, 96], [496, 104], [510, 98], [522, 106],
            [478, 114], [492, 116], [506, 114], [520, 118],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.4" fill="#5A392B" />
          ))}
          <text x="466" y="144" fontSize="11" fontWeight="600" fill="#4A3228" fontFamily="Plus Jakarta Sans, sans-serif">
            Melanin Caps
          </text>
        </g>

        {/* 9. Inflammation & Dermal Microvascular Plexus */}
        <g {...clickableProps('inflammation', 'Inflammation')}>
          <rect
            x="568"
            y="162"
            width="148"
            height="112"
            rx="14"
            fill="rgba(184, 92, 82, 0.12)"
            stroke={isSelected('inflammation') ? '#527B69' : '#B85C52'}
            strokeWidth={isSelected('inflammation') ? 3.5 : 1.6}
            strokeDasharray={isSelected('inflammation') ? 'none' : '5 3'}
          />
          {/* Capillary loop */}
          <path
            d="M588 286 L588 214 Q588 186 616 186 Q644 186 644 214 L644 286"
            fill="none"
            stroke="#C74E46"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M644 286 L644 226 Q644 196 672 196 Q700 196 700 226 L700 286"
            fill="none"
            stroke="#4B799E"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Immune leukocytes */}
          <circle cx="622" cy="236" r="7" fill="#FFFFFF" stroke="#527B69" strokeWidth="2" />
          <circle cx="662" cy="248" r="6" fill="#FFFFFF" stroke="#527B69" strokeWidth="2" />
          <text x="582" y="180" fontSize="11" fontWeight="700" fill="#8C362E" fontFamily="Plus Jakarta Sans, sans-serif">
            Immune / Vascular Zone
          </text>
        </g>

        {/* Callout Labels */}
        <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="600" fill="#24342C">
          <text x="382" y="34">Hair Shaft &amp; Follicle</text>
          <text x="435" y="186">Sebaceous Gland</text>
        </g>
      </svg>

      {/* Quick clickable chip bar below SVG for effortless keyboard/mobile access */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {[
          ['epidermis', 'Epidermis'],
          ['dermis', 'Dermis'],
          ['hypodermis', 'Hypodermis'],
          ['melanocytes', 'Melanocytes'],
          ['melanin', 'Melanin'],
          ['sebaceous-glands', 'Sebaceous Glands'],
          ['hair-follicles', 'Hair Follicles'],
          ['skin-barrier', 'Skin Barrier'],
          ['inflammation', 'Inflammation'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTopic(id)}
            className={`btn btn-sm ${isSelected(id) ? 'btn-primary' : 'btn-secondary'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
