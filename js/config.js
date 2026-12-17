(function () {
  'use strict';

  window.GAME_CONFIG = Object.freeze({
    boss: Object.freeze({
      name: '熔岩巨龍',
      level: 30,
      maxHp: 1200,
      defaultTarget: 'head',
      attackIntervalMs: 4500,
      attackDamage: 95,
      phaseThresholds: Object.freeze([
        Object.freeze({ percent: 70, label: '第二階段' }),
        Object.freeze({ percent: 40, label: '狂暴階段' })
      ]),
      parts: Object.freeze({
        head: Object.freeze({ name: '頭部' }),
        weapon: Object.freeze({ name: '武器' }),
        armor: Object.freeze({ name: '胸甲' })
      })
    }),
    player: Object.freeze({
      level: 28,
      maxHp: 820,
      criticalHpPercent: 25
    }),
    skills: Object.freeze({
      attack: Object.freeze({ name: '普攻', damage: 90, cooldownMs: 1200 }),
      heavy: Object.freeze({ name: '重擊', damage: 180, cooldownMs: 4000 }),
      ultimate: Object.freeze({ name: '必殺技', damage: 360, cooldownMs: 9000 })
    }),
    lootTable: Object.freeze({
      victory: Object.freeze(['巨龍徽章', '熔岩結晶']),
      parts: Object.freeze({
        head: Object.freeze(['龍角碎片']),
        weapon: Object.freeze(['熔岩龍爪']),
        armor: Object.freeze(['龍鱗胸甲'])
      })
    }),
    renderIntervalMs: 100
  });
}());
