  // ---------- Spaceship stage constants ----------
  const LEVELS_PER_CYCLE = 3;        // breakout levels between asteroid runs
  const SPACESHIP_DURATION = 22;     // seconds
  const SHIP_R = 14;
  const SHIP_SPEED_BASE = 480;
  let SHIP_SPEED = SHIP_SPEED_BASE;
  const SHIP_FIRE_COOLDOWN = 0.22;
  const SHIP_PROJECTILE_SPEED = 700;
  const FLIGHT_LEFT = 26, FLIGHT_RIGHT = W - 26;
  const FLIGHT_TOP = H * 0.4, FLIGHT_BOTTOM = H - 30;
  const ASTEROID_TYPES = [
    { r: 14, hp: 1, speed: 150, value: 3, weight: 5 },
    { r: 20, hp: 2, speed: 115, value: 5, weight: 3 },
    { r: 28, hp: 3, speed: 85,  value: 8, weight: 2 }
  ];

