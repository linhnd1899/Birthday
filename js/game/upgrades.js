/**
 * Character kits & themed upgrade cards
 */

export const UPGRADES = [
  // —— Universal ——
  { id: 'magnet', name: 'Hút EXP', desc: 'Thu EXP từ xa hơn', rarity: 'common', chars: null, apply: p => { p.magnetRange += 45; } },
  { id: 'lucky', name: 'Nhân Đôi EXP', desc: 'EXP x2 từ quái', rarity: 'rare', chars: null, apply: p => { p.expMult *= 2; } },
  { id: 'regen', name: 'Hồi Máu', desc: '+0.6 HP/giây', rarity: 'rare', chars: null, apply: p => { p.regen += 0.6; } },

  // —— Ahri (mage) — charm, slow, high damage ——
  { id: 'ahri_charm_power', name: 'Charm Mạnh Hơn', desc: '+25% sát thương charm', rarity: 'common', chars: ['mage'], apply: p => { p.damageMult *= 1.25; } },
  { id: 'ahri_spirit_rush', name: 'Spirit Rush', desc: '+12% tốc chạy', rarity: 'common', chars: ['mage'], apply: p => { p.speedMult *= 1.12; } },
  { id: 'ahri_seduce', name: 'Seduction', desc: 'Làm chậm mạnh hơn 20%', rarity: 'rare', chars: ['mage'], apply: p => { p.slowOnHit = Math.min(0.75, (p.slowOnHit || 0.45) + 0.12); p.slowDuration += 0.4; } },
  { id: 'ahri_double_charm', name: 'Đôi Charm', desc: 'Ném thêm 1 charm', rarity: 'rare', chars: ['mage'], apply: p => { p.projectileCount += 1; } },
  { id: 'ahri_essence_theft', name: 'Essence Theft', desc: 'Hồi 2 HP khi charm trúng', rarity: 'epic', chars: ['mage'], apply: p => { p.lifeSteal = (p.lifeSteal || 0) + 2; } },
  { id: 'ahri_fox_fire', name: 'Fox-Fire', desc: 'Charm nổ lan 3 mục tiêu', rarity: 'epic', chars: ['mage'], apply: p => { p.explosive = true; } },
  { id: 'ahri_spirit_orbs', name: 'Hồn Fox Quay', desc: '3 orb bảo vệ quanh bạn', rarity: 'legendary', chars: ['mage'], apply: p => { p.orbitSwords = (p.orbitSwords || 0) + 3; } },
  { id: 'ahri_triple', name: 'Tam Charm', desc: 'Ném 3 charm cùng lúc', rarity: 'legendary', chars: ['mage'], apply: p => { p.projectileCount += 2; } },

  // —— Kai'Sa (sniper) — fast beams, range, low HP ——
  { id: 'kaisa_plasma', name: 'Plasma Beam', desc: '+28% tốc bắn', rarity: 'common', chars: ['sniper'], apply: p => { p.fireRateMult *= 1.28; } },
  { id: 'kaisa_void_step', name: 'Void Step', desc: '+15% tốc chạy', rarity: 'common', chars: ['sniper'], apply: p => { p.speedMult *= 1.15; } },
  { id: 'kaisa_range', name: 'Icathian Optics', desc: 'Tia bắn xa hơn 25%', rarity: 'rare', chars: ['sniper'], apply: p => { p.projectileLife = Math.floor(p.projectileLife * 1.25); } },
  { id: 'kaisa_pierce', name: 'Xuyên Void', desc: 'Tia xuyên 1 mục tiêu', rarity: 'rare', chars: ['sniper'], apply: p => { p.pierce += 1; } },
  { id: 'kaisa_double_beam', name: 'Đôi Tia', desc: 'Thêm 1 tia mỗi phát', rarity: 'epic', chars: ['sniper'], apply: p => { p.projectileCount += 1; } },
  { id: 'kaisa_crit', name: 'Predator Instinct', desc: '+12% chí mạng', rarity: 'epic', chars: ['sniper'], apply: p => { p.critChance += 0.12; } },
  { id: 'kaisa_evolved', name: 'Evolved Cannons', desc: '3 tia · crit x2', rarity: 'legendary', chars: ['sniper'], apply: p => { p.projectileCount += 2; p.critMult += 0.5; } },
  { id: 'kaisa_homing', name: 'Living Weapon', desc: 'Thêm rocket dẫn đường', rarity: 'legendary', chars: ['sniper'], apply: p => { p.homing = true; } },

  // —— Jayce (hunter) — melee hammer + ranged cannon, tanky ——
  { id: 'jayce_hammer', name: 'Thunder Hammer', desc: '+30% sát thương cận chiến', rarity: 'common', chars: ['hunter'], apply: p => { p.meleeDamageMult = (p.meleeDamageMult || 1) * 1.3; } },
  { id: 'jayce_cannon', name: 'Mercury Cannon', desc: '+22% sát thương đạn', rarity: 'common', chars: ['hunter'], apply: p => { p.damageMult *= 1.22; } },
  { id: 'jayce_gate', name: 'Acceleration Gate', desc: '+14% tốc chạy', rarity: 'common', chars: ['hunter'], apply: p => { p.speedMult *= 1.14; } },
  { id: 'jayce_fortify', name: 'Fortified', desc: '+30 HP tối đa', rarity: 'rare', chars: ['hunter'], apply: p => { p.maxHp += 30; p.hp = Math.min(p.hp + 30, p.maxHp); } },
  { id: 'jayce_shock', name: 'Shock Blast', desc: 'Đạn pháo nổ vùng', rarity: 'rare', chars: ['hunter'], apply: p => { p.explosive = true; } },
  { id: 'jayce_transform', name: 'Transform', desc: 'Búa đánh nhanh hơn 20%', rarity: 'epic', chars: ['hunter'], apply: p => { p.meleeRateMult = (p.meleeRateMult || 1) * 1.2; } },
  { id: 'jayce_capacitor', name: 'Hextech Capacitor', desc: '+25% tốc bắn pháo', rarity: 'epic', chars: ['hunter'], apply: p => { p.fireRateMult *= 1.25; } },
  { id: 'jayce_aegis', name: 'Golden Aegis', desc: '+50 HP · hồi máu', rarity: 'legendary', chars: ['hunter'], apply: p => { p.maxHp += 50; p.hp = Math.min(p.hp + 50, p.maxHp); p.regen += 0.8; } },
  { id: 'jayce_gears', name: 'Gears Quay', desc: '4 bánh răng hextech', rarity: 'legendary', chars: ['hunter'], apply: p => { p.orbitSwords = (p.orbitSwords || 0) + 4; } },
];

const RARITY_WEIGHT = { common: 50, rare: 30, epic: 15, legendary: 5 };

export function rollUpgrades(count = 3, taken = new Set(), charType = 'mage') {
  const pool = UPGRADES.filter(u => {
    if (taken.has(u.id)) return false;
    if (u.chars && !u.chars.includes(charType)) return false;
    return true;
  });
  const picks = [];

  while (picks.length < count && pool.length) {
    const total = pool.reduce((s, u) => s + RARITY_WEIGHT[u.rarity], 0);
    let roll = Math.random() * total;
    for (const u of pool) {
      roll -= RARITY_WEIGHT[u.rarity];
      if (roll <= 0) {
        picks.push(u);
        pool.splice(pool.indexOf(u), 1);
        break;
      }
    }
  }
  return picks;
}

export function createPlayerStats(charType) {
  const base = {
    charType,
    hp: 100,
    maxHp: 100,
    speed: 2.75,
    speedMult: 1,
    damage: 12,
    damageMult: 1,
    fireRate: 400,
    fireRateMult: 1,
    lastShot: 0,
    lastMelee: 0,
    projectileCount: 1,
    pierce: 0,
    explosive: false,
    critChance: 0.05,
    critMult: 1.5,
    bulletSize: 5,
    weaponType: 'bullet',
    spread: 0.08,
    projectileSpeed: 10,
    projectileLife: 120,
    regen: 0,
    lifeSteal: 0,
    orbitSwords: 0,
    orbitAngle: 0,
    homing: false,
    fireAura: false,
    chain: false,
    magnetRange: 60,
    expMult: 1,
    level: 1,
    exp: 0,
    expToLevel: 30,
    kills: 0,
    invuln: 0,
    meleeFlash: 0,
    meleeDamageMult: 1,
    meleeRateMult: 1,
  };

  if (charType === 'mage') {
    // Ahri — slow charm, high damage, balanced HP & range
    Object.assign(base, {
      hp: 100,
      maxHp: 100,
      speed: 2.75,
      damage: 26,
      fireRate: 720,
      weaponType: 'charm',
      projectileSpeed: 9,
      projectileLife: 155,
      bulletSize: 9,
      spread: 0.05,
      slowOnHit: 0.45,
      slowDuration: 1.8,
      color: '#fd79a8',
    });
  } else if (charType === 'sniper') {
    // Kai'Sa — fastest beams, lowest damage, longest range, lowest HP
    Object.assign(base, {
      hp: 72,
      maxHp: 72,
      speed: 3.05,
      damage: 9,
      fireRate: 195,
      weaponType: 'beam',
      projectileSpeed: 16,
      projectileLife: 190,
      bulletSize: 4,
      spread: 0.025,
      pierce: 0,
      color: '#a29bfe',
    });
  } else if (charType === 'hunter') {
    // Jayce — melee hammer + ranged cannon, highest HP
    Object.assign(base, {
      hp: 145,
      maxHp: 145,
      speed: 2.65,
      damage: 15,
      meleeDamage: 34,
      meleeRange: 92,
      meleeRate: 500,
      meleeArc: Math.PI * 0.72,
      fireRate: 460,
      weaponType: 'cannon',
      projectileSpeed: 11,
      projectileLife: 115,
      bulletSize: 6,
      spread: 0.06,
      color: '#74b9ff',
    });
  }

  return base;
}
