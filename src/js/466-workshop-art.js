  // Tiny enamel illustrations, keyed by game item so language changes keep the artwork.
  const workshopArt = {
    cannon: `<path fill="#51a7d2" stroke="#adfaff" stroke-width="2" d="M5 26 33 8l7 13-27 13Z"/>
      <path d="M32 9l7 12M9 33h19l4 7H6Z" fill="#db4552" stroke="#ffe096" stroke-width="4"/>
      <circle cx="18" cy="33" r="8" fill="#aa4540" stroke="#ffce72" stroke-width="3"/><circle cx="18" cy="33" r="3" fill="#ffe5ab"/>
      <circle cx="41" cy="8" r="5" fill="#f3ffff"/> `,
    rocket: `<path d="m22 38-16-18 8-5 8 14V12h7v17l7-14 7 5-15 18Z" fill="#55bfcf" stroke="#bafcff" stroke-width="2"/>
      <path fill="#c33d50" stroke="#ffd277" stroke-width="3" d="M15 30h20l-4 12H19Z"/>
      <g fill="#f5ffff"><circle cx="7" cy="10" r="5"/><circle cx="25" cy="6" r="5"/><circle cx="42" cy="10" r="5"/></g>`,
    field: `<path fill="#1e90b2" stroke="#8ffbee" stroke-width="3" d="m24 3 17 7v11q0 14-17 23Q7 35 7 21V10Z"/>
      <path fill="#85ffe9" d="m24 6 15 6v8q0 11-15 21Z" opacity=".55"/>
      <path stroke="#fff" stroke-width="2.5" d="M24 13v19m-8-14 16 9m-16 0 16-9"/> `,
    ammo: `<g fill="#f8ffff" stroke="#99daff" stroke-width="2">
      <circle cx="24" cy="12" r="8"/><circle cx="13" cy="20" r="8"/><circle cx="35" cy="20" r="8"/><circle cx="24" cy="23" r="8"/></g>
      <path d="M5 24h38l-3 17H8Z" fill="#b2603b" stroke="#ffce80" stroke-width="3"/>
      <path d="M8 32h32M15 25v15m18-15v15" stroke="#ffe19f" stroke-width="2"/> `,
    paddleWidth: `<path d="M4 23h40v11H4Z" fill="#d84e55" stroke="#ffda85" stroke-width="2"/>
      <path d="M5 24h38M7 39h33l4-3" stroke="#fbf8de" stroke-width="4"/>
      <path d="M5 12h38m-32-6-6 6 6 6m26-12 6 6-6 6" fill="none" stroke="#8bffda" stroke-width="3"/>`,
    cannonDamage: `<path d="m28 3-9 10L8 7l4 11-10 6 11 5-4 13 13-6 7 9 3-12 14-3-9-9 5-11-12 4Z" fill="#ff8458"/>
      <path d="m28 6-14 21h9l-3 15 15-22h-9Z" fill="#fff5a5" stroke="#ffc85b" stroke-width="2"/>`,
    dropRate: `<path d="M7 21h34v20H7Z" fill="#1fba9c" stroke="#8affda" stroke-width="2"/>
      <path d="M4 15h40v9H4Z" fill="#ed5063" stroke="#ffadb4" stroke-width="2"/>
      <path d="M24 15C-1 14 16-8 24 15 32-8 49 14 24 15Z" fill="none" stroke="#ffda75" stroke-width="4"/>
      <path d="M24 15v27" stroke="#ffe29a" stroke-width="7"/>`,
    shipSpeed: `<path d="M4 9h15M2 15h10m-9 9h6" stroke="#9ef7ff" stroke-width="3"/>
      <path d="M13 17q16 13 29 0l-4 12q-19 6-25 0Z" fill="#d7374c" stroke="#ffdb7b" stroke-width="2.5"/>
      <path d="M18 33v5m15-5v5M7 39h31q6 0 6-6" fill="none" stroke="#ffeeac" stroke-width="3"/>`,
    life: `<path d="M24 42 7 25C-7 11 13-3 24 12 35-3 55 11 41 25Z" fill="#fc536b" stroke="#ffbbaf" stroke-width="2.5"/>
      <path d="M24 17v14m-7-7h14" stroke="#fff7df" stroke-width="4"/>`
  };
