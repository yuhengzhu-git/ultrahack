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
    objective: 'Break through the high-security hall to reach the final lab',
    storyTag: 'TIP — SHIELD GUARD',
    storyMsg: 'Hold Shield (L / Right Click) to stop 3 damage per hit, or tap right before a melee strike to stun attackers!',
    width: 2100,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2100, h: 120, oneWay: false },
      { x: 420, y: 485, w: 250, h: 16, oneWay: true, style: 'catwalk' },
      { x: 960, y: 430, w: 280, h: 16, oneWay: true, style: 'catwalk' },
      { x: 1440, y: 505, w: 240, h: 16, oneWay: true, style: 'catwalk' },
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
      { kind: 'life', lifeId: 'life_f4', x: 1560, y: 505 },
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

  // ==================== ROOM 6: FUTURE ACT 2 — TALL BUILDING ROOF & WINDOW DROP ====================
  {
    id: 6,
    era: 'future',
    year: '3084',
    roofFloorY: 265,
    title: 'SECTOR 01 — TALL TOWER ROOF (YEAR 3084)',
    objective: 'Break the roof window, jump down inside, and recover Machine Piece 1/3',
    storyTag: 'ROOFTOP LANDING // YEAR 3084',
    storyMsg: 'You appeared on the roof of a towering future skyscraper! Slash the ROOF WINDOW, jump down inside, and recover pieces of the shattered machine on your way up.',
    width: 2050,
    spawn: { x: 130, y: 265 },
    platforms: [
      // Tall skyscraper rooftop floor (with open window gap at x=690..910)
      { x: 0, y: 265, w: 690, h: 24, oneWay: false, style: 'roof' },
      { x: 910, y: 265, w: 1140, h: 24, oneWay: false, style: 'roof' },
      // Building lower interior floor below the roof window
      { x: 0, y: FLOOR_Y, w: 2050, h: 120, oneWay: false },
      // Ascending platforms starting the climb back up the tower
      { x: 1180, y: 515, w: 210, h: 14, oneWay: true, style: 'holo' },
      { x: 1430, y: 420, w: 240, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      {
        x: 690,
        y: 265,
        w: 220,
        h: 22,
        hp: 20,
        material: 'roof_window',
        horizontal: true,
        label: 'ROOF WINDOW [SLASH TO BREAK]',
      },
      {
        x: 1090,
        y: 0,
        w: 26,
        h: 265,
        hp: 9999,
        material: 'wall',
        indestructible: true,
        label: 'ROOF EDGE',
      },
      { x: 1915, y: FLOOR_Y - 175, w: 28, h: 175, hp: 40, material: 'energy', isExit: true, label: 'TOWER LIFT ▲' },
    ],
    enemies: [
      { type: 'cyber', x: 520, y: 265 },
      { type: 'cyber', x: 1080, y: FLOOR_Y },
      { type: 'laser', x: 1680, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'piece', pieceId: 'coil', pieceName: 'CHRONO COIL', x: 1550, y: 420 },
      { kind: 'medkit', x: 260, y: FLOOR_Y },
    ],
    props: [
      { kind: 'antenna', x: 220, y: 265 },
      { kind: 'antenna', x: 1020, y: 265 },
      { kind: 'holosign', x: 160, y: 155, text: 'SKY-TOWER ROOF // FLOOR 90' },
      { kind: 'holosign', x: 1220, y: 315, text: 'ASCEND TOWER ▲ // PIECE 1/3' },
    ],
    machine: null,
  },

  // ==================== ROOM 7: TOWER ASCENT — MID FLOORS (PIECE 2/3) ====================
  {
    id: 7,
    era: 'future',
    year: '3084',
    towerAscent: true,
    title: 'SECTOR 02 — TOWER ASCENT (FLOOR 20 ▲)',
    objective: 'Climb upward through tower security and recover Machine Piece 2/3',
    storyTag: 'ASCENDING THE TOWER',
    storyMsg: 'Climbing up toward the summit! Find the FLUX CORE on the upper deck—watch for Glitch Assassins blinking behind your guard.',
    width: 2150,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2150, h: 120, oneWay: false },
      { x: 320, y: 515, w: 240, h: 14, oneWay: true, style: 'holo' },
      { x: 620, y: 420, w: 250, h: 14, oneWay: true, style: 'holo' },
      { x: 930, y: 325, w: 290, h: 14, oneWay: true, style: 'holo' },
      { x: 1320, y: 420, w: 250, h: 14, oneWay: true, style: 'holo' },
      { x: 1620, y: 515, w: 220, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      { x: 1260, y: FLOOR_Y - 170, w: 22, h: 170, hp: 40, material: 'energy', label: 'LASER LOCK' },
      { x: 2015, y: FLOOR_Y - 175, w: 28, h: 175, hp: 40, material: 'energy', isExit: true, label: 'FLOOR 50 ▲' },
    ],
    enemies: [
      { type: 'assassin', x: 660, y: FLOOR_Y },
      { type: 'laser', x: 1120, y: 325 },
      { type: 'cyber', x: 1460, y: FLOOR_Y },
      { type: 'laser', x: 1790, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'piece', pieceId: 'core', pieceName: 'FLUX CORE', x: 1030, y: 325 },
      { kind: 'medkit', x: 1445, y: 420 },
      { kind: 'life', lifeId: 'life_s2', x: 1730, y: 515 },
    ],
    props: [
      { kind: 'holosign', x: 240, y: 360, text: 'TOWER ASCENT ▲ FLOOR 20' },
      { kind: 'holosign', x: 1480, y: 310, text: 'NEXT LIFT: FLOOR 50 ▲' },
    ],
    machine: null,
  },

  // ==================== ROOM 8: TOWER ASCENT — UPPER SPIRE (PIECE 3/3) ====================
  {
    id: 8,
    era: 'future',
    year: '3084',
    towerAscent: true,
    title: 'SECTOR 03 — DATA SPIRE ASCENT (FLOOR 50 ▲)',
    objective: 'Grab the final Machine Piece 3/3 and breach the summit gate',
    storyTag: 'NEARING THE SUMMIT',
    storyMsg: 'One final machine piece left on the high spire deck! Claim the TIME PRISM and fight your way to the summit Chrono-Nexus.',
    width: 2150,
    spawn: { x: 100, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2150, h: 120, oneWay: false },
      { x: 340, y: 515, w: 240, h: 14, oneWay: true, style: 'holo' },
      { x: 640, y: 420, w: 250, h: 14, oneWay: true, style: 'holo' },
      { x: 980, y: 420, w: 250, h: 14, oneWay: true, style: 'holo' },
      { x: 1300, y: 325, w: 290, h: 14, oneWay: true, style: 'holo' },
      { x: 1650, y: 480, w: 230, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [
      { x: 890, y: FLOOR_Y - 175, w: 24, h: 175, hp: 45, material: 'energy', label: 'FIREWALL' },
      { x: 2015, y: FLOOR_Y - 180, w: 28, h: 180, hp: 45, material: 'energy', isExit: true, label: 'SUMMIT NEXUS ▲' },
    ],
    enemies: [
      { type: 'cyber_enforcer', x: 620, y: FLOOR_Y },
      { type: 'assassin', x: 1180, y: FLOOR_Y },
      { type: 'laser', x: 1510, y: 325 },
      { type: 'assassin', x: 1760, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'piece', pieceId: 'prism', pieceName: 'TIME PRISM', x: 1400, y: 325 },
      { kind: 'medkit', x: 765, y: 420 },
      { kind: 'medkit', x: 1880, y: FLOOR_Y },
    ],
    props: [
      { kind: 'holosign', x: 240, y: 350, text: 'DATA SPIRE ▲ FLOOR 50' },
      { kind: 'holosign', x: 1440, y: 225, text: 'SUMMIT NEXUS ABOVE ▲' },
    ],
    machine: null,
  },

  // ==================== ROOM 9: TOWER SUMMIT — THE CHRONO-NEXUS (BOSS + REBUILD MACHINE) ====================
  {
    id: 9,
    era: 'future',
    year: '3084',
    title: 'FINAL SECTOR — TOWER SUMMIT (CHRONO-NEXUS)',
    objective: 'Defeat the Chrono-Warden and install the 3 machine pieces to return to 2026',
    storyTag: 'SUMMIT REACHED // 3/3 PIECES',
    storyMsg: 'All 3 machine pieces recovered! Defeat the CHRONO-WARDEN, install the pieces into the Return Machine, and warp home to 2026!',
    width: 1820,
    spawn: { x: 130, y: FLOOR_Y },
    platforms: [
      { x: 0, y: FLOOR_Y, w: 1820, h: 120, oneWay: false },
      { x: 340, y: 505, w: 260, h: 14, oneWay: true, style: 'holo' },
      { x: 1080, y: 505, w: 260, h: 14, oneWay: true, style: 'holo' },
    ],
    barriers: [],
    enemies: [
      { type: 'boss', x: 1180, y: FLOOR_Y },
    ],
    pickups: [
      { kind: 'medkit', x: 470, y: 505 },
      { kind: 'life', lifeId: 'life_boss', x: 1210, y: 505 },
    ],
    props: [
      { kind: 'holosign', x: 1380, y: 300, text: 'RETURN MACHINE // INSTALL 3 PIECES' },
    ],
    machine: {
      kind: 'return',
      x: 1590,
      y: FLOOR_Y,
      label: 'INSTALL PIECES & RETURN TO 2026 [E]',
    },
  },
];

  UH.LEVELS = LEVELS;
})();
