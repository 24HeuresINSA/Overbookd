export function pastEditionWatermark(edition: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="100">
    <text x="105" y="65" text-anchor="middle" transform="rotate(-20 105 50)"
      font-family="sans-serif" font-size="48" font-weight="700" fill="#ff6666">
      ${edition}ᵉ
    </text>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
