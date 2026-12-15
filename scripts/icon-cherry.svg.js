// Returns an SVG <g> of the Cherry Bomb mascot centred at (0,0), radius r.
module.exports = (r, mono) => {
  const O = mono ? '#000' : '#4A2C2A';
  const f = (c) => (mono ? '#000' : c);
  return `
  <g stroke="${O}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M 0 ${-r * 0.85} Q ${r * 0.15} ${-r * 1.5} ${r * 0.55} ${-r * 1.65}" fill="none" stroke="${f('#5B3A1A')}" stroke-width="${r * 0.13}"/>
    <path d="M ${r * 0.5} ${-r * 1.62} Q ${r * 1.05} ${-r * 1.9} ${r * 1.15} ${-r * 1.35} Q ${r * 0.75} ${-r * 1.25} ${r * 0.5} ${-r * 1.62} Z" fill="${f('#7BC043')}" stroke-width="${r * 0.07}"/>
    <circle r="${r}" fill="${mono ? '#000' : 'url(#cg)'}" stroke-width="${r * 0.09}"/>
  </g>
  ${
    mono
      ? ''
      : `
  <ellipse cx="${-r * 0.38}" cy="${-r * 0.42}" rx="${r * 0.18}" ry="${r * 0.12}" fill="rgba(255,255,255,0.75)"/>
  <ellipse cx="${-r * 0.57}" cy="${r * 0.2}" rx="${r * 0.15}" ry="${r * 0.08}" fill="rgba(255,120,140,0.5)"/>
  <ellipse cx="${r * 0.57}" cy="${r * 0.2}" rx="${r * 0.15}" ry="${r * 0.08}" fill="rgba(255,120,140,0.5)"/>
  <g stroke="${O}" stroke-width="${r * 0.05}">
    <circle cx="${-r * 0.34}" cy="${-r * 0.12}" r="${r * 0.22}" fill="#fff"/>
    <circle cx="${r * 0.34}" cy="${-r * 0.12}" r="${r * 0.22}" fill="#fff"/>
  </g>
  <circle cx="${-r * 0.27}" cy="${-r * 0.1}" r="${r * 0.12}" fill="#2B1A10"/>
  <circle cx="${r * 0.41}" cy="${-r * 0.1}" r="${r * 0.12}" fill="#2B1A10"/>
  <circle cx="${-r * 0.31}" cy="${-r * 0.15}" r="${r * 0.04}" fill="#fff"/>
  <circle cx="${r * 0.37}" cy="${-r * 0.15}" r="${r * 0.04}" fill="#fff"/>
  <path d="M ${-r * 0.25} ${r * 0.25} Q 0 ${r * 0.58} ${r * 0.25} ${r * 0.25} Z" fill="#7A1F1F" stroke="${O}" stroke-width="${r * 0.06}" stroke-linejoin="round"/>
  <path d="M ${-r * 0.6} ${-r * 0.5} L ${-r * 0.15} ${-r * 0.4} M ${r * 0.6} ${-r * 0.5} L ${r * 0.15} ${-r * 0.4}" stroke="${O}" stroke-width="${r * 0.08}" stroke-linecap="round"/>`
  }
  `;
};
