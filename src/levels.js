(() => {
  const UH = (window.UH = window.UH || {});
  const { FLOOR_Y } = UH;

  /**
   * 9 hand-crafted rooms spanning Act 1 (Present Day 2026: breaking through the building,
   * finding the shield in the Armory, discovering the Weird Machine at the end)
   * and Act 2 (Year 3084: fighting through futuristic stickmen & the Chrono-Warden to return home).
   */
  const LEVELS = [
  // ==================== ROOM 1: LOBBY BREACH ====================
  {
    id: 1,
    era: 'present',
    year: '2026',
    title: 'FLOOR 01 — LOBBY BREACH',
    objective: 'Smash through the glass barrier and defeat building security',
    storyTag: 'BREACH INITIATED',
    storyMsg: 'Sword drawn. Break through the building—slash glass doors and take down any stickman in your way.',
    width: 1750,
    spawn: { x: 110, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1750, h: 120, oneWay: false },
      { x: 520, y: 495, w: 220, h: 16, oneWay: true, style: 'desk' },
      { x: 1020, y: 475, w: 250, h: 16, oneWay: true, style: 'catwalk' },
    ],
    barriers: [
      { x: 370, y: FLOOR_Y - 165, w: 22, h: 165, hp: 20, material: 'glass', label: 'SLASH TO BREAK' },
      { x: 1615, y: FLOOR_Y - 170, w: 28, h: 170, hp: 30, material: 'security', isExit: true, label: 'FLOOR 02' },
    ],
    enemies: [
      { type: 'guard', x: 740, y: FLOOR_Y },
      { type: 'guard', x: 1260, y: FLOOR_Y },
    ],
    pickups: [],
    props: [
      { kind: 'sign', x: 160, y: 410, text: 'ULTRA-CORP HQ // LOBBY' },
      { kind: 'camera', x: 640, y: 210 },
      { kind: 'window', x: 240, y: 210, w: 280, h: 220 },
      { kind: 'window', x: 840, y: 210, w: 320, h: 220 },
    ],
    machine: null,
  },

  // ==================== ROOM 2: OFFICE FLOOR ====================
  {
    id: 2,
    era: 'present',
    year: '2026',
    title: 'FLOOR 02 — EXECUTIVE OFFICES',
    objective: 'Push through the office security force',
    storyTag: 'BUILDING ALERT',
    storyMsg: 'Security knows you breached the lobby. Watch out for fast Knife Rushers—use SHIFT / K to dash through attacks.',
    width: 1950,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1950, h: 120, oneWay: false },
      { x: 360, y: 500, w: 240, h: 16, oneWay: true, style: 'desk' },
      { x: 780, y: 430, w: 260, h: 16, oneWay: true, style: 'catwalk' },
      { x: 1240, y: 500, w: 250, h: 16, oneWay: true, style: 'desk' },
    ],
    barriers: [
      { x: 680, y: FLOOR_Y - 155, w: 22, h: 155, hp: 25, material: 'glass', label: 'PARTITION' },
      { x: 1815, y: FLOOR_Y - 170, w: 28, h: 170, hp: 30, material: 'security', isExit: true, label: 'ARMORY' },
    ],
    enemies: [
      { type: 'guard', x: 560, y: FLOOR_Y },
      { type: 'rusher', x: 1060, y: FLOOR_Y },
      { type: 'guard', x: 1460, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 910, y: 430 },
    ],
    props: [
      { kind: 'sign', x: 180, y: 400, text: 'SECTOR B // OFFICES' },
      { kind: 'window', x: 340, y: 200, w: 300, h: 210 },
      { kind: 'window', x: 1120, y: 200, w: 340, h: 210 },
      { kind: 'camera', x: 1380, y: 200 },
    ],
    machine: null,
  },

  // ==================== ROOM 3: THE ARMORY (SHIELD ROOM!) ====================
  {
    id: 3,
    era: 'present',
    year: '2026',
    title: 'FLOOR 03 — ARMORY VAULT',
    objective: 'Claim the Aegis Shield in the armory and survive the ambush',
    storyTag: 'ARMORY DETECTED',
    storyMsg: 'A tactical SHIELD is locked inside this room! Break the vault glass, grab it, and test blocking/parrying (L / Right Click).',
    width: 1920,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1920, h: 120, oneWay: false },
      { x: 580, y: 465, w: 320, h: 16, oneWay: true, style: 'catwalk' },
      { x: 1220, y: 485, w: 260, h: 16, oneWay: true, style: 'catwalk' },
    ],
    barriers: [
      { x: 530, y: FLOOR_Y - 175, w: 24, h: 175, hp: 25, material: 'glass', label: 'VAULT GLASS' },
      { x: 1785, y: FLOOR_Y - 170, w: 28, h: 170, hp: 35, material: 'security', isExit: true, label: 'FLOOR 04' },
    ],
    enemies: [
      { type: 'guard', x: 420, y: FLOOR_Y },
      { type: 'gunner', x: 1480, y: FLOOR_Y },
      { type: 'rusher', x: 1300, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'shield', x: 740, y: FLOOR_Y },
      { kind: 'medkit', x: 740, y: 465 },
    ],
    props: [
      { kind: 'sign', x: 640, y: 315, text: 'ARMORY VAULT // AEGIS SHIELD' },
      { kind: 'rack', x: 620, y: FLOOR_Y },
      { kind: 'rack', x: 840, y: FLOOR_Y },
      { kind: 'camera', x: 1120, y: 205 },
    ],
    machine: null,
  },

  // ==================== ROOM 4: SECURITY CORRIDOR ====================
  {
    id: 4,
    era: 'present',
    year: '2026',
    title: 'FLOOR 04 — HIGH-SECURITY HALL',
    objective: 'Deflect gunfire with your shield and break through to the final lab',
    storyTag: 'TIP — PERFECT PARRY',
    storyMsg: 'Tap Shield (L / Right Click) right before a bullet or heavy baton hits to PARRY—reflecting shots and stunning attackers!',
    width: 2100,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2100, h: 120, oneWay: false },
      { x: 420, y: 485, w: 250, h: 16, oneWay: true, style: 'catwalk' },
      { x: 960, y: 430, w: 280, h: 16, oneWay: true, style: 'catwalk' },
      { x: 1440, y: 490, w: 240, h: 16, oneWay: true, style: 'catwalk' },
    ],
    barriers: [
      { x: 850, y: FLOOR_Y - 170, w: 24, h: 170, hp: 35, material: 'glass', label: 'SECURITY GLASS' },
      { x: 1965, y: FLOOR_Y - 170, w: 28, h: 170, hp: 35, material: 'security', isExit: true, label: 'SUB-LAB OMEGA' },
    ],
    enemies: [
      { type: 'enforcer', x: 660, y: FLOOR_Y },
      { type: 'gunner', x: 1090, y: 430 },
      { type: 'rusher', x: 1320, y: FLOOR_Y },
      { type: 'gunner', x: 1680, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 1100, y: FLOOR_Y },
    ],
    props: [
      { kind: 'sign', x: 180, y: 390, text: 'RESTRICTED // LAB ACCESS AHEAD' },
      { kind: 'window', x: 400, y: 200, w: 340, h: 210 },
      { kind: 'window', x: 1280, y: 200, w: 340, h: 210 },
      { kind: 'camera', x: 880, y: 200 },
    ],
    machine: null,
  },

  // ==================== ROOM 5: END OF BUILDING — THE WEIRD MACHINE ====================
  {
    id: 5,
    era: 'present',
    year: '2026',
    title: 'FLOOR 05 — END OF THE BUILDING (LAB OMEGA)',
    objective: 'Clear the final guards and investigate the weird machine',
    storyTag: 'END OF THE BUILDING',
    storyMsg: 'You reached the end of the building... wait—what is that strange humming machine in the back of the lab?',
    width: 1950,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1950, h: 120, oneWay: false },
      { x: 460, y: 480, w: 260, h: 16, oneWay: true, style: 'catwalk' },
      { x: 960, y: 460, w: 260, h: 16, oneWay: true, style: 'catwalk' },
    ],
    barriers: [
      { x: 1330, y: FLOOR_Y - 180, w: 24, h: 180, hp: 30, material: 'glass', label: 'CONTAINMENT' },
    ],
    enemies: [
      { type: 'enforcer', x: 740, y: FLOOR_Y },
      { type: 'gunner', x: 1120, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 590, y: 480 },
    ],
    props: [
      { kind: 'sign', x: 1420, y: 310, text: 'PROJECT CHRONO // DO NOT TOUCH' },
      { kind: 'window', x: 260, y: 200, w: 320, h: 210 },
      { kind: 'camera', x: 940, y: 200 },
    ],
    machine: {
      kind: 'weird',
      x: 1640,
      y: FLOOR_Y,
      label: 'WEIRD MACHINE [E]',
    },
  },

  // ==================== ROOM 6: FUTURE ACT 2 — NEON SKYBRIDGE ====================
  {
    id: 6,
    era: 'future',
    year: '3084',
    title: 'SECTOR 01 — NEON SKYBRIDGE (YEAR 3084)',
    objective: 'Survive the future patrols and find a way back to 2026',
    storyTag: 'TEMPORAL DISPLACEMENT // YEAR 3084',
    storyMsg: 'That weird machine teleported you 1,058 years into the FUTURE! Fight toward the Chrono-Nexus to return to the present day.',
    width: 2050,
    spawn: { x: 120, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2050, h: 120, oneWay: false },
      { x: 460, y: 485, w: 260, h: 14, oneWay: true, style: 'holo' },
      { x: 980, y: 430, w: 280, h: 14, oneWay: true, style: 'holo' },
      { x: 1480, y: 485, w: 240, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      { x: 820, y: FLOOR_Y - 165, w: 22, h: 165, hp: 35, material: 'energy', label: 'HOLO-GATE' },
      { x: 1915, y: FLOOR_Y - 175, w: 28, h: 175, hp: 40, material: 'energy', isExit: true, label: 'TRANSIT HUB' },
    ],
    enemies: [
      { type: 'cyber', x: 640, y: FLOOR_Y },
      { type: 'laser', x: 1180, y: FLOOR_Y },
      { type: 'cyber', x: 1580, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 1120, y: 430 },
    ],
    props: [
      { kind: 'holosign', x: 220, y: 370, text: 'NEO-METRO // 3084 AD' },
      { kind: 'holosign', x: 1320, y: 340, text: 'RETURN GATE -> 3 SECTORS' },
    ],
    machine: null,
  },

  // ==================== ROOM 7: CHRONO-TRANSIT HUB ====================
  {
    id: 7,
    era: 'future',
    year: '3084',
    title: 'SECTOR 02 — CHRONO-TRANSIT DECK',
    objective: 'Push past Laser Troopers and Glitch Assassins',
    storyTag: 'ANOMALY PURSUIT',
    storyMsg: 'Future security flagged you as a temporal intruder! Watch for Glitch Assassins blinking behind your guard.',
    width: 2150,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2150, h: 120, oneWay: false },
      { x: 380, y: 490, w: 240, h: 14, oneWay: true, style: 'holo' },
      { x: 820, y: 410, w: 300, h: 14, oneWay: true, style: 'holo' },
      { x: 1320, y: 485, w: 260, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      { x: 1080, y: FLOOR_Y - 170, w: 22, h: 170, hp: 40, material: 'energy', label: 'LASER LOCK' },
      { x: 2015, y: FLOOR_Y - 175, w: 28, h: 175, hp: 40, material: 'energy', isExit: true, label: 'DATA SPIRE' },
    ],
    enemies: [
      { type: 'assassin', x: 640, y: FLOOR_Y },
      { type: 'laser', x: 960, y: 410 },
      { type: 'cyber', x: 1420, y: FLOOR_Y },
      { type: 'laser', x: 1780, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 1450, y: 485 },
    ],
    props: [
      { kind: 'holosign', x: 260, y: 360, text: 'TEMPORAL INTRUDER DETECTED' },
      { kind: 'holosign', x: 1520, y: 340, text: 'SPIRE ACCESS ->' },
    ],
    machine: null,
  },

  // ==================== ROOM 8: DATA SPIRE BREACH ====================
  {
    id: 8,
    era: 'future',
    year: '3084',
    title: 'SECTOR 03 — DATA SPIRE BREACH',
    objective: 'Break through the Spire elite guard to reach the Chrono-Nexus',
    storyTag: 'APPROACHING RETURN GATE',
    storyMsg: 'The Chrono-Nexus is right beyond this firewall. Break through the elite squad!',
    width: 2150,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2150, h: 120, oneWay: false },
      { x: 430, y: 480, w: 260, h: 14, oneWay: true, style: 'holo' },
      { x: 940, y: 420, w: 300, h: 14, oneWay: true, style: 'holo' },
      { x: 1480, y: 480, w: 260, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      { x: 860, y: FLOOR_Y - 175, w: 24, h: 175, hp: 45, material: 'energy', label: 'FIREWALL' },
      { x: 2015, y: FLOOR_Y - 180, w: 28, h: 180, hp: 45, material: 'energy', isExit: true, label: 'CHRONO-NEXUS' },
    ],
    enemies: [
      { type: 'cyber_enforcer', x: 640, y: FLOOR_Y },
      { type: 'assassin', x: 1180, y: FLOOR_Y },
      { type: 'laser', x: 1580, y: 480 },
      { type: 'assassin', x: 1760, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 1090, y: 420 },
      { kind: 'medkit', x: 1880, y: FLOOR_Y },
    ],
    props: [
      { kind: 'holosign', x: 260, y: 360, text: 'CHRONO-NEXUS // RESTRICTED' },
      { kind: 'holosign', x: 1440, y: 330, text: 'WARNING: WARDEN ACTIVE' },
    ],
    machine: null,
  },

  // ==================== ROOM 9: THE CHRONO-NEXUS (BOSS + RETURN TO PRESENT) ====================
  {
    id: 9,
    era: 'future',
    year: '3084',
    title: 'FINAL SECTOR — THE CHRONO-NEXUS',
    objective: 'Defeat the Chrono-Warden and activate the Return Portal to 2026',
    storyTag: 'FINAL GUARDIAN',
    storyMsg: 'The Return Machine is right there! Defeat the CHRONO-WARDEN—parry his energy orbs and glaive strikes to shatter his defense!',
    width: 1820,
    spawn: { x: 130, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1820, h: 120, oneWay: false },
      { x: 340, y: 465, w: 260, h: 14, oneWay: true, style: 'holo' },
      { x: 1080, y: 465, w: 260, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [],
    enemies: [
      { type: 'boss', x: 1180, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 470, y: 465 },
    ],
    props: [
      { kind: 'holosign', x: 1420, y: 300, text: 'RETURN GATE // TARGET: 2026' },
    ],
    machine: {
      kind: 'return',
      x: 1590,
      y: FLOOR_Y,
      label: 'RETURN TO 2026 [E]',
    },
  },
];

  UH.LEVELS = LEVELS;
})();
