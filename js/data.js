// All names/content original.
export const WEAPONS = {
  cleaver: { name: 'Iron Cleaver', desc: 'Swings a heavy arc in front of you.', base: { dmg: 13, cd: 1.15, area: 2.7, arc: 2.6 }, evo: 'gravecleaver', with: 'might', style: 'melee', kind: 'slash', icon: 'cleaver', color: '#c9ccd2',
    lv: ['+5 damage', '+15% area', '-10% cooldown', 'Also swings behind you', '+6 damage', '+15% area', '+8 damage & -10% cooldown'] },
  bow: { name: 'Ashwood Bow', desc: 'Looses arrows at the nearest foe.', base: { dmg: 11, cd: 0.8, n: 1, pierce: 1, speed: 18 }, evo: 'stormstring', with: 'haste', style: 'ranged', kind: 'missile', icon: 'bow', color: '#a8743a',
    lv: ['+1 arrow', '+4 damage', '+1 pierce', '-12% cooldown', '+1 arrow', '+5 damage', '+1 arrow & +1 pierce'] },
  staff: { name: 'Ember Staff', desc: 'Hurls fireballs that burst on impact.', base: { dmg: 18, cd: 1.3, rad: 1.6, n: 1, speed: 11 }, evo: 'sunfall', with: 'magic', style: 'magic', kind: 'missile', icon: 'staff', color: '#ff7a2a',
    lv: ['+6 damage', '+20% burst size', '+1 fireball', '-12% cooldown', '+8 damage', '+20% burst size', '+1 fireball & +10 damage'] },
  aura: { name: 'Thorn Ward', desc: 'A ring of thorns hurts anything close.', base: { dmg: 4, cd: 0.5, rad: 2.2 }, evo: 'bramble', with: 'area', style: 'magic', kind: 'aura', icon: 'aura', color: '#7ac85a',
    lv: ['+15% radius', '+2 damage', '+15% radius', '+2 damage', '-15% tick time', '+15% radius', '+4 damage'] },
  orbit: { name: 'Warden Blades', desc: 'Blades circle you for a while.', base: { dmg: 9, cd: 3.2, n: 2, rad: 2.4, dur: 3 }, evo: 'wheel', with: 'thorns', style: 'melee', kind: 'orbit', icon: 'orbit', color: '#e0c060',
    lv: ['+1 blade', '+4 damage', '+0.8s duration', '+1 blade', '+15% radius', '+5 damage', '+1 blade & +1s duration'] },
  frost: { name: 'Frost Shards', desc: 'Sprays icy shards that slow foes.', base: { dmg: 7, cd: 1.3, n: 3, speed: 13, pierce: 2 }, evo: 'blizzard', with: 'regen', style: 'magic', kind: 'missile', icon: 'frost', color: '#9ae0ff',
    lv: ['+2 shards', '+3 damage', '+1 pierce', '-12% cooldown', '+2 shards', '+4 damage', '+3 shards'] },
  bolt: { name: 'Storm Rod', desc: 'Calls lightning on nearby foes.', base: { dmg: 20, cd: 2.0, n: 2, range: 9 }, evo: 'thunder', with: 'luck', style: 'magic', kind: 'strike', rar: 'uncommon', icon: 'bolt', color: '#d8d0ff',
    lv: ['+1 strike', '+8 damage', '-12% cooldown', '+1 strike', '+10 damage', '+1 strike', '+12 damage & +1 strike'] },
  flask: { name: 'Firebomb Flask', desc: 'Lobs flasks that leave burning ground.', base: { dmg: 10, cd: 2.8, n: 1, rad: 1.5, dur: 2.5 }, evo: 'inferno', with: 'swift', style: 'ranged', kind: 'lob', icon: 'flask', color: '#ff9a3a',
    lv: ['+1 flask', '+4 burn damage', '+20% pool size', '+1s burn', '+1 flask', '+5 burn damage', '+1 flask & +20% size'] },
  knives: { name: 'Throwing Knives', desc: 'Throws knives at nearby foes.', evo: 'fan', with: 'vigor', style: 'ranged', kind: 'knives', icon: 'cleaver', color: '#d8dce4',
    lv: ['+1 knife', '+2 damage', '-10% cooldown', '+1 knife', '+3 damage', '+1 pierce', '+1 knife & +3 damage'] },
  greatsword: { name: 'Ironbrand Greatsword', desc: 'Sweeps a huge arc around you.', evo: 'kingsfall', with: 'multi', style: 'melee', kind: 'sweep', icon: 'cleaver', color: '#e8e0c8',
    lv: ['+8 damage', '+12% reach', '-10% cooldown', '+10 damage', '+12% reach', '-10% cooldown', '+14 damage'] },
  dawn: { name: 'Dawnstrike', desc: 'Holy light smites foes around you.', evo: 'gravegrasp', with: 'duration', style: 'magic', kind: 'strike', rar: 'uncommon', icon: 'bolt', color: '#ffe89a',
    lv: ['+1 strike', '+5 damage', '+20% blast', '-12% cooldown', '+1 strike', '+7 damage', '+1 strike & +20% blast'] },
  nova: { name: 'Rime Nova', desc: 'Icy bursts on nearby foes freeze them.', evo: 'barrage', with: 'armor', style: 'magic', kind: 'aura', icon: 'frost', color: '#bfefff',
    lv: ['+2 damage', '+15% burst', '+1 burst', '-12% cooldown', '+3 damage', '+15% burst', '+1 burst & +3 damage'] },
  crossbow: { name: 'Wyrmbone Crossbow', desc: 'Heavy bolts that pierce in a line.', evo: 'wyrmhunter', with: 'ranged', style: 'ranged', kind: 'missile', rar: 'rare', unlock: ['beat', 'frost'], icon: 'bow', color: '#c8b08a',
    lv: ['+6 damage', '+2 pierce', '-10% cooldown', '+1 bolt', '+8 damage', '+2 pierce', '+1 bolt & +10 damage'] },
  chakram: { name: 'Sunsteel Chakram', desc: 'Thrown out and back, cutting all it passes.', evo: 'sunwheel', with: 'magnet', style: 'ranged', kind: 'missile', rar: 'uncommon', unlock: ['beat', 'desert'], icon: 'orbit', color: '#ffd23a',
    lv: ['+1 chakram', '+4 damage', '+15% range', '-10% cooldown', '+5 damage', '+1 chakram', '+6 damage'] },
};
export const EVOS = {
  gravecleaver: { name: 'Gravecleaver', desc: 'A full circle of ruin. Heals on hit.', icon: 'cleaver', color: '#ff5a4a', base: 'cleaver' },
  stormstring: { name: 'Stormstring', desc: 'Volleys of piercing arrows.', icon: 'bow', color: '#7ad0ff', base: 'bow' },
  sunfall: { name: 'Sunfall Staff', desc: 'Meteors rain around you.', icon: 'staff', color: '#ffd23a', base: 'staff' },
  bramble: { name: 'Bramble Crown', desc: 'Huge thorn ring that mends you.', icon: 'aura', color: '#c8ff7a', base: 'aura' },
  wheel: { name: 'Wheel of Ruin', desc: 'Blades never stop turning.', icon: 'orbit', color: '#ffe89a', base: 'orbit' },
  blizzard: { name: 'Blizzard', desc: 'A storm of shards that freezes solid.', icon: 'frost', color: '#e8faff', base: 'frost' },
  thunder: { name: 'Thunderhead', desc: 'Lightning that chains between foes.', icon: 'bolt', color: '#fff27a', base: 'bolt' },
  inferno: { name: 'Inferno Flask', desc: 'Wide, lasting firestorms.', icon: 'flask', color: '#ff4a1a', base: 'flask' },
  fan: { name: 'Obsidian Fan', desc: 'Fans of obsidian blades.', icon: 'cleaver', color: '#ff7a3a', base: 'knives' },
  kingsfall: { name: 'Kingsfall', desc: 'A full circle that hits like a falling tower.', icon: 'cleaver', color: '#ffd23a', base: 'greatsword' },
  gravegrasp: { name: 'Grave Grasp', desc: 'Hands of light hold and burn foes.', icon: 'bolt', color: '#c8ff9a', base: 'dawn' },
  barrage: { name: 'Rime Barrage', desc: 'Huge freezing barrages.', icon: 'frost', color: '#ffffff', base: 'nova' },
  wyrmhunter: { name: 'Wyrmhunter Arbalest', desc: 'Volleys of bolts that pass through everything.', icon: 'bow', color: '#ff9a5a', base: 'crossbow' },
  sunwheel: { name: 'Sunwheel', desc: 'Many chakrams that never stop.', icon: 'orbit', color: '#fff27a', base: 'chakram' },
};
export const ITEMS = {
  keg: { name: 'Powder Keg', desc: 'Blows up everything close to you.', rarity: 'Common', icon: 'keg', sell: 15 },
  draught: { name: 'Red Draught', desc: 'Restores half your hitpoints.', rarity: 'Common', icon: 'potion', sell: 12 },
  rime: { name: 'Rime Scroll', desc: 'Freezes every foe on screen for 5s.', rarity: 'Rare', icon: 'scroll', sell: 25 },
  lode: { name: 'Lodestone', desc: 'Pulls in every experience shard.', rarity: 'Common', icon: 'magnet', sell: 10 },
  fury: { name: 'Fury Tonic', desc: '+60% damage for 12 seconds.', rarity: 'Rare', icon: 'tonic', sell: 25 },
};
// XP curve mirrors the reference exactly: O2(n) = total XP to reach level n
const NZE = [1, 1.1040895136738123, 1.2190136542044754, 1.3459001926323562, 1.4859942891369484, 1.640670712015276, 1.8114473285278132];
const OZE = (() => { const t = [0, 0]; let e = 0; for (let l = 1; l < 126; l++) { e += Math.floor(l + 300 * 2 ** Math.floor(l / 7) * NZE[l % 7]); t.push(Math.floor(e / 4)); } return t; })();
export const XP_TOTAL = n => Math.floor(OZE[Math.min(Math.max(n, 1), 126)] * (1 + (n - 1) / 40));
export const XP_NEXT = n => XP_TOTAL(n + 1) - XP_TOTAL(n);
// ---------- icons (original SVG) ----------
const O = 'stroke="#140c06" stroke-width="1.6" stroke-linejoin="round"';
const IC = {
  cleaver: c => `<path d="M9 31l4 4 3-3-4-4z" fill="#6a4426" ${O}/><path d="M11 29l4 0 0-4z" fill="#c9a74a" ${O}/><path d="M14 26L30 6l4 2-2 6-14 15z" fill="${c}" ${O}/><path d="M17 25L31 9" stroke="#fff8" stroke-width="1.2"/>`,
  bow: c => `<path d="M10 6c14 4 22 12 24 26" fill="none" stroke="#3a2210" stroke-width="5"/><path d="M10 6c14 4 22 12 24 26" fill="none" stroke="${c}" stroke-width="3"/><path d="M10 6L34 32" stroke="#e8e2d0" stroke-width="1"/><path d="M8 30L28 12" stroke="#5a3a22" stroke-width="2"/><path d="M28 12l-1 5 4-4z" fill="#ddd" ${O}/>`,
  staff: c => `<path d="M10 34L27 13" stroke="#140c06" stroke-width="5"/><path d="M10 34L27 13" stroke="#6a4426" stroke-width="3"/><circle cx="29" cy="10" r="6" fill="${c}" ${O}/><circle cx="27" cy="8" r="2" fill="#fff8"/>`,
  aura: c => `<circle cx="20" cy="20" r="13" fill="none" stroke="#140c06" stroke-width="5"/><circle cx="20" cy="20" r="13" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="4 3"/><path d="M20 4l2 5h-4zM20 36l2-5h-4zM4 20l5 2v-4zM36 20l-5 2v-4z" fill="${c}" ${O}/>`,
  orbit: c => `<circle cx="20" cy="20" r="4" fill="#8a8f98" ${O}/><path d="M20 3l4 9-4 2-4-2zM20 37l4-9-4-2-4 2z" fill="${c}" ${O}/><path d="M3 20l9 4 2-4-2-4zM37 20l-9 4-2-4 2-4z" fill="${c}" ${O}/>`,
  frost: c => `<path d="M20 4l4 10-4 4-4-4zM20 36l4-10-4-4-4 4zM6 12l10 4 0 5-5 1zM34 28l-10-4 0-5 5-1z" fill="${c}" ${O}/><circle cx="20" cy="20" r="3" fill="#fff"/>`,
  bolt: c => `<path d="M23 3L9 22h8l-4 15 16-21h-8l4-13z" fill="${c}" ${O}/>`,
  flask: c => `<path d="M16 6h8v8l7 14c1 4-1 7-5 7H14c-4 0-6-3-5-7l7-14z" fill="#d8e0e8" ${O}/><path d="M11 25h18l2 4c0 3-2 5-5 5H14c-3 0-5-2-4-5z" fill="${c}"/><rect x="15" y="3" width="10" height="4" fill="#8a5a2e" ${O}/>`,
  gauntlet: () => `<path d="M10 34V18l4-8h4v8l3-9h4l-1 9 4-7 4 2-5 12v9z" fill="#8a7a6a" ${O}/><rect x="9" y="30" width="20" height="5" fill="#5a4a3a" ${O}/>`,
  quiver: () => `<path d="M12 12l14-6 6 4-12 26-6-2z" fill="#7a4a2a" ${O}/><path d="M20 10l6-8M24 10l6-6M16 12l4-9" stroke="#e8e2d0" stroke-width="2"/><path d="M26 2l2 3M30 4l1 3" stroke="#c83a2a" stroke-width="3"/>`,
  tome: () => `<path d="M7 9h12l1 2 1-2h12v24H21l-1 2-1-2H7z" fill="#3a5aa0" ${O}/><path d="M10 12h8v18h-8zM22 12h8v18h-8z" fill="#efe6cc"/><circle cx="26" cy="20" r="2.5" fill="#d8b040"/>`,
  heart: () => `<path d="M20 33L8 20c-4-5-1-12 5-12 3 0 5 2 7 4 2-2 4-4 7-4 6 0 9 7 5 12z" fill="#c83a3a" ${O}/><path d="M12 13c1-2 3-2 4-1" stroke="#fff8" stroke-width="2" fill="none"/><path d="M20 2v6" stroke="#d8b040" stroke-width="2"/>`,
  hourglass: () => `<path d="M10 5h20M10 35h20" stroke="#6a4426" stroke-width="4"/><path d="M12 7h16c0 8-6 10-6 13s6 5 6 13H12c0-8 6-10 6-13s-6-5-6-13z" fill="#cfe4f0" ${O}/><path d="M15 32h10l-5-6z" fill="#e0c060"/>`,
  ring: () => `<circle cx="16" cy="22" r="9" fill="none" stroke="#140c06" stroke-width="5"/><circle cx="16" cy="22" r="9" fill="none" stroke="#e0c060" stroke-width="3"/><circle cx="25" cy="18" r="9" fill="none" stroke="#140c06" stroke-width="5"/><circle cx="25" cy="18" r="9" fill="none" stroke="#c8ccd4" stroke-width="3"/><circle cx="25" cy="9" r="3" fill="#6ae0a0" ${O}/>`,
  clover: () => `<g fill="#4aa83a" ${O}><circle cx="15" cy="14" r="6"/><circle cx="25" cy="14" r="6"/><circle cx="15" cy="24" r="6"/><circle cx="25" cy="24" r="6"/></g><path d="M20 20c2 6 6 10 10 14" stroke="#2a6a1a" stroke-width="3" fill="none"/>`,
  boots: () => `<path d="M12 5h10v18l10 4v6H8V27l4-4z" fill="#7a5030" ${O}/><path d="M24 12l8-6M24 17l9-3" stroke="#e8f0ff" stroke-width="2"/>`,
  magnet: () => `<path d="M8 8h8v12c0 3 2 5 4 5s4-2 4-5V8h8v12c0 8-5 13-12 13S8 28 8 20z" fill="#c83a3a" ${O}/><path d="M8 8h8v5H8zM24 8h8v5h-8z" fill="#d8dce4" ${O}/>`,
  plate: () => `<path d="M9 8l7-3h8l7 3 3 9-5 1v16H11V18l-5-1z" fill="#8a92a0" ${O}/><path d="M16 5c0 4 8 4 8 0" fill="none" stroke="#140c06" stroke-width="1.5"/><path d="M20 12v18" stroke="#6a7280" stroke-width="2"/>`,
  keg: () => `<rect x="9" y="10" width="22" height="24" rx="6" fill="#8a5a2e" ${O}/><path d="M9 16h22M9 28h22" stroke="#3a3a3a" stroke-width="3"/><path d="M20 10c0-4 4-6 7-6" stroke="#d8c080" stroke-width="2" fill="none"/><circle cx="28" cy="4" r="2.5" fill="#ffd23a"/>`,
  potion: () => `<path d="M16 4h8v7c6 2 9 7 9 12 0 7-6 12-13 12S7 30 7 23c0-5 3-10 9-12z" fill="#c8303a" ${O}/><rect x="15" y="2" width="10" height="4" fill="#8a5a2e" ${O}/><path d="M12 20c1-3 3-5 5-5" stroke="#fff8" stroke-width="2" fill="none"/>`,
  scroll: () => `<rect x="8" y="9" width="24" height="22" fill="#efe2bc" ${O}/><rect x="5" y="6" width="6" height="28" rx="3" fill="#9a6a3a" ${O}/><rect x="29" y="6" width="6" height="28" rx="3" fill="#9a6a3a" ${O}/><path d="M20 13v14M14 20h12M16 15l8 10M24 15l-8 10" stroke="#5ab8e8" stroke-width="2"/>`,
  tonic: () => `<path d="M14 6h12l-2 6 6 10c2 6-2 12-10 12s-12-6-10-12l6-10z" fill="#e88a2a" ${O}/><path d="M14 22l4-4 4 4 4-4" stroke="#fff" stroke-width="2" fill="none"/>`,
  coin: () => `<ellipse cx="20" cy="26" rx="12" ry="5" fill="#b08020" ${O}/><ellipse cx="20" cy="21" rx="12" ry="5" fill="#d8a830" ${O}/><ellipse cx="20" cy="16" rx="12" ry="5" fill="#f0c840" ${O}/>`,
  skull: () => `<path d="M8 18c0-8 5-13 12-13s12 5 12 13c0 4-2 6-4 7v5H12v-5c-2-1-4-3-4-7z" fill="#e8e2d0" ${O}/><circle cx="15" cy="19" r="3.5" fill="#140c06"/><circle cx="25" cy="19" r="3.5" fill="#140c06"/>`,
  casket: () => `<rect x="6" y="16" width="28" height="17" fill="#7a4a24" ${O}/><path d="M6 16c0-7 6-10 14-10s14 3 14 10z" fill="#9a6030" ${O}/><path d="M6 20h28M20 6v27" stroke="#d8b040" stroke-width="3"/><rect x="17" y="17" width="6" height="7" fill="#e8c850" ${O}/>`,
};
export function icon(name, color) { const f = IC[name] || IC.casket; return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${f(color || '#c9ccd2')}</svg>`; }
