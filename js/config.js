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
    feedback: Object.freeze({
      playerAttackMs: 280,
      bossAttackMs: 240,
      bossFlashMs: 260,
      shakeMs: 300,
      damageFloatMs: 850,
      hitstopMs: Object.freeze({
        heavy: 80,
        ultimate: 110,
        partBreak: 120
      }),
      audio: Object.freeze({
        masterVolume: 0.14,
        envelopeMs: 8,
        sounds: Object.freeze({
          hit: Object.freeze([
            Object.freeze({ frequency: 240, endFrequency: 110, durationMs: 120, delayMs: 0, wave: 'triangle', volume: 0.75 })
          ]),
          heavy: Object.freeze([
            Object.freeze({ frequency: 150, endFrequency: 55, durationMs: 210, delayMs: 0, wave: 'sawtooth', volume: 1 }),
            Object.freeze({ frequency: 680, endFrequency: 330, durationMs: 95, delayMs: 35, wave: 'square', volume: 0.34 })
          ]),
          ultimate: Object.freeze([
            Object.freeze({ frequency: 110, endFrequency: 42, durationMs: 330, delayMs: 0, wave: 'sawtooth', volume: 0.9 }),
            Object.freeze({ frequency: 520, endFrequency: 180, durationMs: 260, delayMs: 35, wave: 'triangle', volume: 0.62 })
          ]),
          playerHit: Object.freeze([
            Object.freeze({ frequency: 170, endFrequency: 68, durationMs: 190, delayMs: 0, wave: 'triangle', volume: 0.8 })
          ]),
          partBreak: Object.freeze([
            Object.freeze({ frequency: 880, endFrequency: 1160, durationMs: 120, delayMs: 0, wave: 'sine', volume: 0.65 }),
            Object.freeze({ frequency: 1320, endFrequency: 1760, durationMs: 180, delayMs: 75, wave: 'sine', volume: 0.8 })
          ]),
          victory: Object.freeze([
            Object.freeze({ frequency: 523, endFrequency: 523, durationMs: 170, delayMs: 0, wave: 'sine', volume: 0.65 }),
            Object.freeze({ frequency: 659, endFrequency: 659, durationMs: 170, delayMs: 120, wave: 'sine', volume: 0.65 }),
            Object.freeze({ frequency: 784, endFrequency: 1046, durationMs: 380, delayMs: 240, wave: 'triangle', volume: 0.8 })
          ])
        })
      })
    }),
    renderIntervalMs: 100
  });
}());
