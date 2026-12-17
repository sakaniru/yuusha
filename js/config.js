(function () {
  'use strict';

  window.GAME_CONFIG = Object.freeze({
    storageKey: 'brave-soul-local-save-v1',
    defaultLevelId: 'slime-king',
    defaultTarget: 'head',
    partBreakThresholds: Object.freeze([
      Object.freeze({ percent: 70, label: '第二階段' }),
      Object.freeze({ percent: 40, label: '狂暴階段' })
    ]),
    levels: Object.freeze([
      Object.freeze({
        id: 'slime-king',
        label: 'Lv.1 史萊姆王',
        boss: Object.freeze({
          name: '史萊姆王',
          image: 'assets/boss_1.png',
          level: 1,
          maxHp: 900,
          attackIntervalMs: 5000,
          attackDamage: 65,
          parts: Object.freeze({
            head: Object.freeze({ name: '凝膠核心' }),
            weapon: Object.freeze({ name: '黏液觸手' }),
            armor: Object.freeze({ name: '史萊姆外殼' })
          })
        }),
        rewardCoins: 80,
        equipmentDrops: Object.freeze(['slime_blade', 'gel_armor']),
        lootTable: Object.freeze({
          victory: Object.freeze(['slime_gel']),
          parts: Object.freeze({
            head: Object.freeze(['slime_core']),
            weapon: Object.freeze(['sticky_tendril']),
            armor: Object.freeze(['gel_shell'])
          })
        })
      }),
      Object.freeze({
        id: 'goblin-general',
        label: 'Lv.2 哥布林將軍',
        boss: Object.freeze({
          name: '哥布林將軍',
          image: 'assets/boss_2.png',
          level: 12,
          maxHp: 1500,
          attackIntervalMs: 4300,
          attackDamage: 95,
          parts: Object.freeze({
            head: Object.freeze({ name: '將軍頭盔' }),
            weapon: Object.freeze({ name: '將軍戰斧' }),
            armor: Object.freeze({ name: '將軍鎧甲' })
          })
        }),
        rewardCoins: 160,
        equipmentDrops: Object.freeze(['goblin_axe', 'general_armor']),
        lootTable: Object.freeze({
          victory: Object.freeze(['goblin_coin']),
          parts: Object.freeze({
            head: Object.freeze(['general_crest']),
            weapon: Object.freeze(['heavy_axe_head']),
            armor: Object.freeze(['goblin_plate'])
          })
        })
      }),
      Object.freeze({
        id: 'dark-knight',
        label: 'Lv.3 暗黑騎士',
        boss: Object.freeze({
          name: '暗黑騎士',
          image: 'assets/boss_3.png',
          level: 25,
          maxHp: 2200,
          attackIntervalMs: 3800,
          attackDamage: 130,
          parts: Object.freeze({
            head: Object.freeze({ name: '暗黑面甲' }),
            weapon: Object.freeze({ name: '闇騎長劍' }),
            armor: Object.freeze({ name: '黑騎鎧甲' })
          })
        }),
        rewardCoins: 300,
        equipmentDrops: Object.freeze(['dark_blade', 'knight_armor']),
        lootTable: Object.freeze({
          victory: Object.freeze(['dark_essence']),
          parts: Object.freeze({
            head: Object.freeze(['dark_visor']),
            weapon: Object.freeze(['knight_sword_shard']),
            armor: Object.freeze(['shadow_plate'])
          })
        })
      })
    ]),
    art: Object.freeze({
      player: 'assets/player.png',
      background: 'assets/bg_1.png',
      parts: Object.freeze({
        head: 'assets/part_head.png',
        weapon: 'assets/part_weapon.png',
        armor: 'assets/part_chest.png'
      })
    }),
    player: Object.freeze({
      level: 28,
      baseMaxHp: 820,
      baseAttackPower: 90,
      criticalHpPercent: 25
    }),
    skills: Object.freeze({
      attack: Object.freeze({ name: '普攻', damage: 90, cooldownMs: 1200 }),
      heavy: Object.freeze({ name: '重擊', damage: 180, cooldownMs: 4000 }),
      ultimate: Object.freeze({ name: '必殺技', damage: 360, cooldownMs: 9000 })
    }),
    equipment: Object.freeze({
      traveler_blade: Object.freeze({ name: '旅人短劍', slot: 'weapon', attackBonus: 0, maxHpBonus: 0 }),
      traveler_coat: Object.freeze({ name: '旅人布甲', slot: 'armor', attackBonus: 0, maxHpBonus: 0 }),
      slime_blade: Object.freeze({ name: '凝膠短刃', slot: 'weapon', attackBonus: 12, maxHpBonus: 0 }),
      gel_armor: Object.freeze({ name: '凝膠護甲', slot: 'armor', attackBonus: 0, maxHpBonus: 70 }),
      goblin_axe: Object.freeze({ name: '將軍戰斧', slot: 'weapon', attackBonus: 24, maxHpBonus: 0 }),
      general_armor: Object.freeze({ name: '將軍板甲', slot: 'armor', attackBonus: 0, maxHpBonus: 130 }),
      dark_blade: Object.freeze({ name: '暗黑長刃', slot: 'weapon', attackBonus: 40, maxHpBonus: 0 }),
      knight_armor: Object.freeze({ name: '黑騎士重甲', slot: 'armor', attackBonus: 0, maxHpBonus: 220 })
    }),
    materials: Object.freeze({
      slime_gel: '史萊姆黏液',
      slime_core: '史萊姆核心',
      sticky_tendril: '黏液觸手',
      gel_shell: '凝膠外殼',
      goblin_coin: '哥布林徽記',
      general_crest: '將軍徽章',
      heavy_axe_head: '戰斧碎片',
      goblin_plate: '哥布林板甲片',
      dark_essence: '暗影精華',
      dark_visor: '暗黑面甲碎片',
      knight_sword_shard: '闇騎長劍碎片',
      shadow_plate: '黑騎鎧甲片'
    }),
    startingProfile: Object.freeze({
      coins: 0,
      equipment: Object.freeze(['traveler_blade', 'traveler_coat']),
      equipped: Object.freeze({ weapon: 'traveler_blade', armor: 'traveler_coat' })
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
