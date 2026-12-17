(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var partButtons = document.querySelectorAll('.part-button');
  var skillButtons = document.querySelectorAll('.skill-button');
  var storageWarning = '';
  var profile = loadProfile();
  var state;

  function createDefaultProfile() {
    return {
      coins: config.startingProfile.coins,
      materials: {},
      equipmentInventory: config.startingProfile.equipment.slice(),
      equipped: {
        weapon: config.startingProfile.equipped.weapon,
        armor: config.startingProfile.equipped.armor
      },
      currentLevelId: config.defaultLevelId
    };
  }

  function isKnownLevel(levelId) {
    return config.levels.some(function (level) {
      return level.id === levelId;
    });
  }

  function findLevel(levelId) {
    return config.levels.find(function (level) {
      return level.id === levelId;
    }) || config.levels[0];
  }

  function ownsEquipment(itemId, equipmentInventory) {
    return Object.prototype.hasOwnProperty.call(config.equipment, itemId) &&
      equipmentInventory.indexOf(itemId) !== -1;
  }

  function loadProfile() {
    var raw;
    try {
      raw = window.localStorage.getItem(config.storageKey);
    } catch (error) {
      storageWarning = '無法讀取本機存檔，瀏覽器可能封鎖了 localStorage。';
      console.error('Unable to read local save.', error);
      return createDefaultProfile();
    }

    if (!raw) {
      return createDefaultProfile();
    }

    var saved;
    try {
      saved = JSON.parse(raw);
    } catch (error) {
      storageWarning = '存檔格式無法讀取，進度尚未覆寫。';
      console.error('Local save contains invalid JSON.', error);
      return createDefaultProfile();
    }
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      storageWarning = '存檔資料格式無效，進度尚未覆寫。';
      console.error('Local save has an invalid shape.');
      return createDefaultProfile();
    }

    var normalized = createDefaultProfile();
    if (Number.isFinite(saved.coins) && saved.coins >= 0) {
      normalized.coins = Math.floor(saved.coins);
    }
    if (Array.isArray(saved.equipmentInventory)) {
      var equipmentInventory = saved.equipmentInventory.filter(function (itemId) {
        return Object.prototype.hasOwnProperty.call(config.equipment, itemId);
      });
      if (equipmentInventory.length) {
        normalized.equipmentInventory = equipmentInventory;
      }
    }
    ['weapon', 'armor'].forEach(function (slot) {
      var hasSlotItem = normalized.equipmentInventory.some(function (itemId) {
        return config.equipment[itemId].slot === slot;
      });
      var defaultItemId = config.startingProfile.equipped[slot];
      if (!hasSlotItem) {
        normalized.equipmentInventory.push(defaultItemId);
      }

      var savedItemId = saved.equipped && saved.equipped[slot];
      if (ownsEquipment(savedItemId, normalized.equipmentInventory) &&
          config.equipment[savedItemId].slot === slot) {
        normalized.equipped[slot] = savedItemId;
      } else {
        normalized.equipped[slot] = normalized.equipmentInventory.find(function (itemId) {
          return config.equipment[itemId].slot === slot;
        }) || defaultItemId;
      }
    });

    var materials = {};
    if (saved.materials && typeof saved.materials === 'object' && !Array.isArray(saved.materials)) {
      Object.keys(config.materials).forEach(function (materialId) {
        var amount = saved.materials[materialId];
        if (Number.isFinite(amount) && amount > 0) {
          materials[materialId] = Math.floor(amount);
        }
      });
    }
    normalized.materials = materials;
    if (isKnownLevel(saved.currentLevelId)) {
      normalized.currentLevelId = saved.currentLevelId;
    }
    return normalized;
  }

  function saveProfile() {
    try {
      window.localStorage.setItem(config.storageKey, JSON.stringify(profile));
      storageWarning = '';
      return true;
    } catch (error) {
      storageWarning = '自動存檔失敗；請檢查瀏覽器儲存空間或權限。';
      console.error('Unable to save local progress.', error);
      return false;
    }
  }

  function equippedItem(slot) {
    return config.equipment[profile.equipped[slot]];
  }

  function getPlayerMaxHp() {
    return config.player.baseMaxHp + equippedItem('armor').maxHpBonus;
  }

  function getPlayerAttackPower() {
    return config.player.baseAttackPower + equippedItem('weapon').attackBonus;
  }

  function createBattleState(levelId) {
    var level = findLevel(levelId);
    var cooldowns = {};
    Object.keys(config.skills).forEach(function (skillId) {
      cooldowns[skillId] = 0;
    });

    return {
      levelId: level.id,
      bossHp: level.boss.maxHp,
      playerMaxHp: getPlayerMaxHp(),
      playerAttackPower: getPlayerAttackPower(),
      playerHp: getPlayerMaxHp(),
      destroyedParts: [],
      triggeredThresholds: [],
      selectedPart: config.defaultTarget,
      cooldowns: cooldowns,
      nextBossAttackAt: Date.now() + level.boss.attackIntervalMs,
      rewardSummary: null,
      result: null
    };
  }

  function render() {
    window.GameRenderer.render(state, profile, storageWarning);
  }

  function selectPart(partId) {
    var level = findLevel(state.levelId);
    if (!level.boss.parts[partId] || state.result || state.destroyedParts.indexOf(partId) !== -1) {
      return;
    }

    state.selectedPart = partId;
    window.GameRenderer.setBattleLog('已鎖定' + level.boss.parts[partId].name + '，選擇技能發動攻擊。');
    render();
  }

  function firstAvailablePart(level) {
    return Object.keys(level.boss.parts).find(function (partId) {
      return state.destroyedParts.indexOf(partId) === -1;
    }) || null;
  }

  function processPartBreakThresholds(level, previousBossHp) {
    var brokenNames = [];

    config.partBreakThresholds.forEach(function (threshold) {
      var thresholdHp = level.boss.maxHp * threshold.percent / 100;
      var alreadyTriggered = state.triggeredThresholds.indexOf(threshold.percent) !== -1;
      if (alreadyTriggered || previousBossHp < thresholdHp || state.bossHp >= thresholdHp) {
        return;
      }

      state.triggeredThresholds.push(threshold.percent);
      var partId = state.selectedPart;
      if (state.destroyedParts.indexOf(partId) !== -1) {
        partId = firstAvailablePart(level);
      }
      if (!partId) {
        return;
      }

      state.destroyedParts.push(partId);
      brokenNames.push(level.boss.parts[partId].name);
      if (state.selectedPart === partId || state.destroyedParts.indexOf(state.selectedPart) !== -1) {
        state.selectedPart = firstAvailablePart(level) || partId;
      }
    });

    if (brokenNames.length) {
      window.GameRenderer.setBattleLog('部位破壞！' + brokenNames.join('、') + '已破壞。', true);
    }
    return brokenNames.length > 0;
  }

  function awardVictoryRewards(level) {
    var earnedMaterials = {};
    var materialIds = level.lootTable.victory.slice();
    state.destroyedParts.forEach(function (partId) {
      materialIds = materialIds.concat(level.lootTable.parts[partId] || []);
    });

    materialIds.forEach(function (materialId) {
      profile.materials[materialId] = (profile.materials[materialId] || 0) + 1;
      earnedMaterials[materialId] = (earnedMaterials[materialId] || 0) + 1;
    });
    profile.coins += level.rewardCoins;
    Array.prototype.push.apply(profile.equipmentInventory, level.equipmentDrops);
    state.rewardSummary = {
      coins: level.rewardCoins,
      materials: earnedMaterials,
      equipment: level.equipmentDrops.slice()
    };
    saveProfile();
  }

  function useSkill(skillId) {
    var now = Date.now();
    var skill = config.skills[skillId];

    if (!skill || state.result || state.cooldowns[skillId] > now) {
      return;
    }

    var level = findLevel(state.levelId);
    var previousBossHp = state.bossHp;
    var damage = Math.round(skill.damage * state.playerAttackPower / config.player.baseAttackPower);
    state.cooldowns[skillId] = now + skill.cooldownMs;
    state.bossHp = Math.max(0, state.bossHp - damage);
    var brokePart = processPartBreakThresholds(level, previousBossHp);
    if (!brokePart) {
      window.GameRenderer.setBattleLog('對' + level.boss.name + '造成 ' + damage + ' 點傷害！');
    }

    window.GameRenderer.onBossHit(skillId, damage, brokePart);

    if (state.bossHp === 0) {
      state.result = 'win';
      awardVictoryRewards(level);
      window.GameRenderer.playSound('victory');
    }

    render();
  }

  function tick() {
    if (!state.result && Date.now() >= state.nextBossAttackAt) {
      var level = findLevel(state.levelId);
      state.nextBossAttackAt = Date.now() + level.boss.attackIntervalMs;
      state.playerHp = Math.max(0, state.playerHp - level.boss.attackDamage);
      window.GameRenderer.onPlayerHit(level.boss.attackDamage);
      window.GameRenderer.setBattleLog(
        level.boss.name + '發動反擊！你受到 ' + level.boss.attackDamage + ' 點傷害。'
      );
      if (state.playerHp === 0) {
        state.result = 'lose';
      }
    }
    render();
  }

  function equipItem(itemId) {
    var item = config.equipment[itemId];
    if (!item || profile.equipmentInventory.indexOf(itemId) === -1) {
      return;
    }

    profile.equipped[item.slot] = itemId;
    state.playerMaxHp = getPlayerMaxHp();
    state.playerHp = Math.min(state.playerHp, state.playerMaxHp);
    state.playerAttackPower = getPlayerAttackPower();
    saveProfile();
    window.GameRenderer.setBattleLog('已穿戴' + item.name + '。');
    render();
  }

  function switchLevel(levelId) {
    if (!isKnownLevel(levelId)) {
      return;
    }

    profile.currentLevelId = levelId;
    saveProfile();
    state = createBattleState(levelId);
    document.getElementById('level-modal').hidden = true;
    window.GameRenderer.setBattleLog('已切換關卡，新的討伐開始！');
    render();
  }

  function restart() {
    state = createBattleState(profile.currentLevelId);
    document.getElementById('result-modal').hidden = true;
    document.getElementById('inventory-modal').hidden = true;
    document.getElementById('level-modal').hidden = true;
    window.GameRenderer.setBattleLog('選擇部位，再使用技能發動攻擊。');
    render();
  }

  function openModal(modalId) {
    document.getElementById(modalId).hidden = false;
    render();
  }

  Array.prototype.forEach.call(partButtons, function (button) {
    button.addEventListener('click', function () {
      selectPart(button.getAttribute('data-part'));
    });
  });

  Array.prototype.forEach.call(skillButtons, function (button) {
    button.addEventListener('click', function () {
      useSkill(button.getAttribute('data-skill'));
    });
  });

  document.getElementById('inventory-open').addEventListener('click', function () {
    openModal('inventory-modal');
  });
  document.getElementById('level-open').addEventListener('click', function () {
    openModal('level-modal');
  });
  document.getElementById('equipment-list').addEventListener('click', function (event) {
    var button = event.target.closest('[data-equip-id]');
    if (button) {
      equipItem(button.getAttribute('data-equip-id'));
    }
  });
  document.getElementById('level-list').addEventListener('click', function (event) {
    var button = event.target.closest('[data-level-id]');
    if (button) {
      switchLevel(button.getAttribute('data-level-id'));
    }
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-modal-close]'), function (button) {
    button.addEventListener('click', function () {
      document.getElementById(button.getAttribute('data-modal-close')).hidden = true;
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.modal-backdrop'), function (backdrop) {
    backdrop.addEventListener('click', function (event) {
      if (event.target === backdrop && backdrop.id !== 'result-modal') {
        backdrop.hidden = true;
      }
    });
  });
  document.getElementById('replay-button').addEventListener('click', restart);

  state = createBattleState(profile.currentLevelId);
  render();
  if (storageWarning) {
    window.GameRenderer.setBattleLog(storageWarning);
  }
  window.setInterval(tick, config.renderIntervalMs);
}());
