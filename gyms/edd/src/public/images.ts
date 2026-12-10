/**
 * Stand-in pictures for the simulated myEDD pages, served at /static/img/.
 * They are plain shapes drawn for the gym, not the state's logos or artwork.
 */
const svg = (width: number, height: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">${body}</svg>`;

export const IMAGES: Record<string, string> = {
  "cagov.svg": svg(
    96,
    34,
    `<rect width="96" height="34" fill="none"/><text x="2" y="25" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#fff">CA</text><text x="42" y="25" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#fff">.GOV</text>`,
  ),
  // Same 150 x 85 frame as the live header mark, so it takes the same room.
  "cagov-header.svg": svg(
    150,
    85,
    `<rect width="150" height="85" fill="none"/><text x="2" y="62" font-family="Georgia,serif" font-size="56" font-weight="700" fill="#fff">CA</text><text x="88" y="62" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#fff">.GOV</text>`,
  ),
  "edd.svg": svg(
    111,
    65,
    `<path d="M4 16 Q56 0 107 16" fill="none" stroke="#fdb81e" stroke-width="3"/><text x="4" y="46" font-family="Arial,sans-serif" font-size="30" font-style="italic" font-weight="800" fill="#046b99">EDD</text><text x="66" y="32" font-family="Arial,sans-serif" font-size="6.5" font-weight="700" fill="#046b99">Employment</text><text x="66" y="39" font-family="Arial,sans-serif" font-size="6.5" font-weight="700" fill="#046b99">Development</text><text x="66" y="46" font-family="Arial,sans-serif" font-size="6.5" font-weight="700" fill="#046b99">Department</text><text x="4" y="58" font-family="Arial,sans-serif" font-size="6" letter-spacing="1.4" fill="#046b99">SIMULATION</text>`,
  ),
  "login-left.svg": svg(
    640,
    720,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#046b99"/><stop offset="1" stop-color="#02405c"/></linearGradient></defs><rect width="640" height="720" fill="url(#g)"/><circle cx="470" cy="520" r="150" fill="#0b82b6" opacity=".55"/><rect x="150" y="470" width="300" height="150" rx="26" fill="#b7b5ea" opacity=".85"/><rect x="320" y="400" width="80" height="190" rx="30" fill="#f6c443"/><circle cx="360" cy="370" r="36" fill="#f2d2b6"/>`,
  ),
  "swoosh.svg": svg(640, 120, `<path d="M0 120 Q320 -60 640 120 Z" fill="#fdb81e" opacity=".9"/><path d="M0 120 Q320 -20 640 120 Z" fill="#ffffff"/>`),
};
