(function () {
  'use strict';

  window.GAME_CONFIG = Object.freeze({
    boss: Object.freeze({
      name: '熔岩巨龍',
      level: 30,
      maxHp: 1200,
      defaultTarget: 'head',
      phaseThresholds: Object.freeze([
        Object.freeze({ percent: 70, label: '第二階段' }),
        Object.freeze({ percent: 40, label: '狂暴階段' })
      ]),
      parts: Object.freeze({
        head: Object.freeze({ name: '頭部', maxHp: 240, damageMultiplier: 1.25, loot: '龍角碎片' }),
        weapon: Object.freeze({ name: '武器', maxHp: 280, damageMultiplier: 1, loot: '熔岩龍爪' }),
        armor: Object.freeze({ name: '胸甲', maxHp: 320, damageMultiplier: 0.9, loot: '龍鱗胸甲' })
      })
    }),
    player: Object.freeze({
      level: 28,
      maxHp: 820,
      counterDamage: 95,
      criticalHpPercent: 25
    }),
    skills: Object.freeze({
      attack: Object.freeze({ name: '普攻', damage: 90, cooldownMs: 1200 }),
      heavy: Object.freeze({ name: '重擊', damage: 180, cooldownMs: 4000 }),
      ultimate: Object.freeze({ name: '必殺技', damage: 360, cooldownMs: 9000 })
    }),
    rewards: Object.freeze(['巨龍徽章', '熔岩結晶']),
    renderIntervalMs: 100
  });
}());
