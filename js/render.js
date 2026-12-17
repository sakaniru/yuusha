(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var parts = Object.keys(config.levels[0].boss.parts);
  var skillButtons = Array.prototype.slice.call(document.querySelectorAll('.skill-button'));
  var partButtons = Array.prototype.slice.call(document.querySelectorAll('.part-button'));
  var thresholdMarkers = Array.prototype.slice.call(document.querySelectorAll('.health-threshold'));
  var battlefield = document.querySelector('.battlefield');
  var playerFighter = document.getElementById('player-fighter');
  var bossFighter = document.getElementById('boss-fighter');
  var playerImage = document.getElementById('player-image');
  var bossImage = document.getElementById('boss-image');
  var soundToggle = document.getElementById('sound-toggle');
  var effectTimers = Object.create(null);
  var AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  var audioContext = null;
  var activeOscillators = [];
  var soundEnabled = false;
  var lastInventorySignature = '';
  var lastLevelId = '';

  playerImage.src = config.art.player;
  partButtons.forEach(function (button) {
    var partId = button.getAttribute('data-part');
    button.querySelector('.part-icon').src = config.art.parts[partId];
  });

  playerFighter.querySelector('.player-token').style.setProperty('--attack-duration', config.feedback.playerAttackMs + 'ms');
  playerFighter.querySelector('.fighter-shadow').style.setProperty('--attack-duration', config.feedback.playerAttackMs + 'ms');
  bossFighter.querySelector('.boss-token').style.setProperty('--attack-duration', config.feedback.bossAttackMs + 'ms');
  bossFighter.querySelector('.fighter-shadow').style.setProperty('--attack-duration', config.feedback.bossAttackMs + 'ms');
  bossFighter.querySelector('.boss-token').style.setProperty('--flash-duration', config.feedback.bossFlashMs + 'ms');
  battlefield.style.setProperty('--shake-duration', config.feedback.shakeMs + 'ms');
  var backgroundProbe = new Image();
  backgroundProbe.onload = function () {
    battlefield.style.setProperty('--arena-background', 'url("' + config.art.background + '")');
  };
  backgroundProbe.onerror = function () {
    battlefield.style.removeProperty('--arena-background');
  };
  backgroundProbe.src = config.art.background;

  function playTimedClass(element, className, duration) {
    if (effectTimers[className]) {
      window.clearTimeout(effectTimers[className]);
    }

    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    effectTimers[className] = window.setTimeout(function () {
      element.classList.remove(className);
      delete effectTimers[className];
    }, duration);
  }

  function showDamage(target, amount, skillId) {
    var targetElement = target === 'player'
      ? playerFighter.querySelector('.player-token')
      : bossFighter.querySelector('.boss-token');
    var targetRect = targetElement.getBoundingClientRect();
    var battlefieldRect = battlefield.getBoundingClientRect();
    var damageNumber = document.createElement('span');
    var isSkill = skillId && skillId !== 'attack' && skillId !== 'bossAttack';

    damageNumber.className = 'damage-number ' + (target === 'player' ? 'damage-number--player' : 'damage-number--boss');
    if (isSkill) {
      damageNumber.classList.add('is-special');
    }
    if (skillId === 'heavy') {
      damageNumber.classList.add('is-heavy');
    } else if (skillId === 'ultimate') {
      damageNumber.classList.add('is-ultimate');
    }
    damageNumber.setAttribute('aria-hidden', 'true');
    damageNumber.textContent = '-' + amount;
    damageNumber.style.left = (targetRect.left - battlefieldRect.left + targetRect.width / 2) + 'px';
    damageNumber.style.top = (targetRect.top - battlefieldRect.top + targetRect.height * 0.2) + 'px';
    damageNumber.style.setProperty('--damage-duration', config.feedback.damageFloatMs + 'ms');
    battlefield.appendChild(damageNumber);

    var cleanupTimer = window.setTimeout(function () {
      if (damageNumber.parentNode) {
        damageNumber.parentNode.removeChild(damageNumber);
      }
    }, config.feedback.damageFloatMs + 150);
    damageNumber.addEventListener('animationend', function () {
      window.clearTimeout(cleanupTimer);
      if (damageNumber.parentNode) {
        damageNumber.parentNode.removeChild(damageNumber);
      }
    }, { once: true });
  }

  function playSound(soundId) {
    if (!soundEnabled || !audioContext || audioContext.state === 'closed') {
      return;
    }

    var tones = config.feedback.audio.sounds[soundId];
    if (!tones) {
      return;
    }

    var startTime = audioContext.currentTime;
    tones.forEach(function (tone) {
      var oscillator = audioContext.createOscillator();
      var gain = audioContext.createGain();
      var toneStart = startTime + tone.delayMs / 1000;
      var toneEnd = toneStart + tone.durationMs / 1000;
      var envelope = config.feedback.audio.envelopeMs / 1000;

      oscillator.type = tone.wave;
      oscillator.frequency.setValueAtTime(tone.frequency, toneStart);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, tone.endFrequency), toneEnd);
      gain.gain.setValueAtTime(0.0001, toneStart);
      gain.gain.exponentialRampToValueAtTime(config.feedback.audio.masterVolume * tone.volume, toneStart + envelope);
      gain.gain.exponentialRampToValueAtTime(0.0001, toneEnd);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.onended = function () {
        var oscillatorIndex = activeOscillators.indexOf(oscillator);
        if (oscillatorIndex !== -1) {
          activeOscillators.splice(oscillatorIndex, 1);
        }
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(toneStart);
      oscillator.stop(toneEnd + 0.02);
      activeOscillators.push(oscillator);
    });
  }

  function stopActiveSounds() {
    if (!audioContext) {
      return;
    }

    activeOscillators.slice().forEach(function (oscillator) {
      oscillator.stop(audioContext.currentTime);
    });
  }

  function updateSoundToggle() {
    soundToggle.textContent = soundEnabled ? '♫ 靜音' : '♪ 開啟音效';
    soundToggle.setAttribute('aria-label', soundEnabled ? '靜音' : '開啟音效');
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  }

  function toggleSound() {
    if (soundEnabled) {
      soundEnabled = false;
      stopActiveSounds();
      updateSoundToggle();
      return;
    }
    if (!AudioContextConstructor) {
      setBattleLog('此瀏覽器不支援 Web Audio 音效。');
      return;
    }

    if (!audioContext) {
      audioContext = new AudioContextConstructor();
    }
    soundEnabled = true;
    updateSoundToggle();
    var resume = audioContext.state === 'suspended' ? audioContext.resume() : Promise.resolve();
    resume.then(function () {
      playSound('hit');
    }).catch(function (error) {
      if (!soundEnabled) {
        return;
      }
      soundEnabled = false;
      updateSoundToggle();
      console.error('Unable to enable Web Audio.', error);
      setBattleLog('音效無法啟用，請檢查瀏覽器權限。');
    });
  }

  soundToggle.addEventListener('click', toggleSound);
  updateSoundToggle();

  function setHealth(fill, bar, text, current, max, label) {
    var percentage = Math.max(0, Math.min(100, current / max * 100));
    fill.style.width = percentage + '%';
    bar.setAttribute('aria-valuemax', String(max));
    bar.setAttribute('aria-valuenow', String(current));
    text.textContent = current.toLocaleString() + ' / ' + max.toLocaleString() + (label ? ' ' + label : '');
  }

  function findLevel(levelId) {
    return config.levels.find(function (level) {
      return level.id === levelId;
    }) || config.levels[0];
  }

  function render(state, profile, storageWarning) {
    var level = findLevel(state.levelId);
    var boss = level.boss;
    var bossHealthText = document.getElementById('boss-health-text');
    var playerHealthText = document.getElementById('player-health-text');
    var bossPercentage = state.bossHp / boss.maxHp * 100;
    var phaseLabel = '第一階段';

    config.partBreakThresholds.forEach(function (phase, index) {
      if (bossPercentage < phase.percent) {
        phaseLabel = phase.label;
      }
      var marker = thresholdMarkers[index];
      marker.style.setProperty('--threshold-position', phase.percent + '%');
      marker.querySelector('i').textContent = phase.percent + '%';
    });

    setHealth(
      document.getElementById('boss-health-fill'),
      document.getElementById('boss-health-bar'),
      bossHealthText,
      state.bossHp,
      boss.maxHp,
      ''
    );
    setHealth(
      document.getElementById('player-health-fill'),
      document.getElementById('player-health-bar'),
      playerHealthText,
      state.playerHp,
      state.playerMaxHp,
      'HP'
    );
    document.getElementById('boss-phase').textContent = phaseLabel;
    document.getElementById('boss-name').textContent = boss.name;
    document.getElementById('boss-image').alt = boss.name;
    if (bossImage.getAttribute('src') !== boss.image) {
      bossImage.src = boss.image;
    }
    document.getElementById('boss-level').textContent = 'LV. ' + boss.level;
    document.getElementById('player-level').textContent = 'LV. ' + config.player.level;
    document.getElementById('boss-fighter-name').textContent = boss.name;
    document.getElementById('boss-health-label').textContent = boss.name + '生命';
    document.getElementById('boss-status').textContent = '鎖定中：' + boss.parts[state.selectedPart].name;
    document.getElementById('player-fighter').querySelector('.fighter-status').textContent =
      state.playerHp / state.playerMaxHp * 100 <= config.player.criticalHpPercent ? '狀態危急' : '蓄勢待發';

    partButtons.forEach(function (button) {
      var partId = button.getAttribute('data-part');
      var part = boss.parts[partId];
      var isDestroyed = state.destroyedParts.indexOf(partId) !== -1;
      var isSelected = state.selectedPart === partId;
      var icon = button.querySelector('.part-icon');
      button.querySelector('.part-name').textContent = part.name;
      button.classList.toggle('is-selected', isSelected);
      button.classList.toggle('is-destroyed', isDestroyed);
      button.style.filter = isDestroyed ? 'grayscale(1)' : '';
      icon.alt = isDestroyed ? part.name + '，已破壞' : '';
      button.setAttribute('aria-pressed', String(isSelected));
      button.disabled = isDestroyed || state.result !== null;
      button.setAttribute('aria-label', (isSelected ? '鎖定' : '選擇') + part.name + (isDestroyed ? '，已破壞' : ''));
      document.getElementById('part-state-' + partId).textContent =
        isDestroyed ? '已破壞 ✕' : (partId === config.defaultTarget ? '弱點' : '完整');
    });

    skillButtons.forEach(function (button) {
      var skillId = button.getAttribute('data-skill');
      var skill = config.skills[skillId];
      var damage = Math.round(skill.damage * state.playerAttackPower / config.player.baseAttackPower);
      var remaining = Math.max(0, state.cooldowns[skillId] - Date.now());
      var cooldown = skill.cooldownMs;
      var mask = button.querySelector('.cooldown-mask');
      var label = button.querySelector('.cooldown-label');
      button.disabled = state.result !== null || remaining > 0;
      button.setAttribute('aria-label', skill.name + '，造成 ' + damage + ' 點傷害' + (remaining > 0 ? '，冷卻中' : ''));
      button.classList.toggle('is-cooling', remaining > 0);
      mask.style.setProperty('--cooldown-progress', (remaining / cooldown * 100) + '%');
      label.textContent = remaining > 0 ? (remaining / 1000).toFixed(1) + 's' : '';
    });

    document.getElementById('current-level-label').textContent = level.label;
    document.getElementById('coin-count').textContent = profile.coins.toLocaleString();
    document.getElementById('save-status').textContent = storageWarning || '本機自動存檔';
    renderEquipmentSummary(profile, state);
    renderInventory(profile);
    renderLevelOptions(level);

    if (state.result && document.getElementById('result-modal').hidden) {
      showResult(state, level);
    }
  }

  function renderEquipmentSummary(profile, state) {
    var weapon = config.equipment[profile.equipped.weapon];
    var armor = config.equipment[profile.equipped.armor];
    document.getElementById('equipped-weapon-name').textContent = weapon.name;
    document.getElementById('equipped-armor-name').textContent = armor.name;
    document.getElementById('equipment-attack-stat').textContent = String(state.playerAttackPower);
    document.getElementById('equipment-health-stat').textContent = String(state.playerMaxHp);
  }

  function renderInventory(profile) {
    var signature = JSON.stringify([profile.equipmentInventory, profile.equipped, profile.materials]);
    if (signature === lastInventorySignature) {
      return;
    }
    lastInventorySignature = signature;

    var equipmentList = document.getElementById('equipment-list');
    var materialList = document.getElementById('material-list');
    var equipmentCounts = {};
    equipmentList.innerHTML = '';
    materialList.innerHTML = '';
    profile.equipmentInventory.forEach(function (itemId) {
      equipmentCounts[itemId] = (equipmentCounts[itemId] || 0) + 1;
    });

    var equipmentIds = Object.keys(equipmentCounts);
    if (!equipmentIds.length) {
      var emptyEquipment = document.createElement('p');
      emptyEquipment.className = 'empty-state';
      emptyEquipment.textContent = '目前沒有裝備。';
      equipmentList.appendChild(emptyEquipment);
    }

    equipmentIds.forEach(function (itemId) {
      var item = config.equipment[itemId];
      var isEquipped = profile.equipped[item.slot] === itemId;
      var itemRow = document.createElement('div');
      var itemCopy = document.createElement('div');
      var itemName = document.createElement('strong');
      var itemStats = document.createElement('small');
      var stats = [];
      var equipButton = document.createElement('button');

      itemRow.className = 'equipment-item';
      itemCopy.className = 'equipment-item-copy';
      itemName.textContent = item.name + (equipmentCounts[itemId] > 1 ? ' × ' + equipmentCounts[itemId] : '');
      if (item.attackBonus) {
        stats.push('攻擊力 +' + item.attackBonus);
      }
      if (item.maxHpBonus) {
        stats.push('最大 HP +' + item.maxHpBonus);
      }
      itemStats.textContent = (item.slot === 'weapon' ? '武器' : '防具') + ' ・ ' + (stats.join('／') || '基礎裝備');
      equipButton.className = 'equip-button';
      equipButton.type = 'button';
      equipButton.setAttribute('data-equip-id', itemId);
      equipButton.textContent = isEquipped ? '已穿戴' : '穿戴';
      equipButton.disabled = isEquipped;
      itemCopy.appendChild(itemName);
      itemCopy.appendChild(itemStats);
      itemRow.appendChild(itemCopy);
      itemRow.appendChild(equipButton);
      equipmentList.appendChild(itemRow);
    });

    var materialIds = Object.keys(config.materials).filter(function (materialId) {
      return profile.materials[materialId] > 0;
    });
    if (!materialIds.length) {
      var emptyMaterials = document.createElement('li');
      emptyMaterials.className = 'empty-state';
      emptyMaterials.textContent = '尚未取得素材。';
      materialList.appendChild(emptyMaterials);
    } else {
      materialIds.forEach(function (materialId) {
        var materialRow = document.createElement('li');
        var materialName = document.createElement('span');
        var materialAmount = document.createElement('strong');
        materialName.textContent = config.materials[materialId];
        materialAmount.textContent = '× ' + profile.materials[materialId];
        materialRow.appendChild(materialName);
        materialRow.appendChild(materialAmount);
        materialList.appendChild(materialRow);
      });
    }
  }

  function renderLevelOptions(currentLevel) {
    if (lastLevelId === currentLevel.id) {
      return;
    }
    lastLevelId = currentLevel.id;

    var levelList = document.getElementById('level-list');
    levelList.innerHTML = '';
    config.levels.forEach(function (level) {
      var button = document.createElement('button');
      var copy = document.createElement('span');
      var name = document.createElement('strong');
      var stats = document.createElement('small');
      var status = document.createElement('span');
      var isCurrent = level.id === currentLevel.id;

      button.className = 'stage-option' + (isCurrent ? ' is-current' : '');
      button.type = 'button';
      button.setAttribute('data-level-id', level.id);
      button.setAttribute('aria-pressed', String(isCurrent));
      button.disabled = isCurrent;
      copy.className = 'stage-option-copy';
      name.textContent = level.label;
      stats.textContent = level.boss.name + ' ・ HP ' + level.boss.maxHp.toLocaleString() +
        ' ・ 攻擊 ' + level.boss.attackDamage;
      status.className = 'stage-current-label';
      status.textContent = isCurrent ? '目前關卡' : '前往關卡 →';
      copy.appendChild(name);
      copy.appendChild(stats);
      button.appendChild(copy);
      button.appendChild(status);
      levelList.appendChild(button);
    });
  }

  function showResult(state, level) {
    var won = state.result === 'win';
    var modal = document.getElementById('result-modal');
    document.getElementById('result-title').textContent = won ? '討伐完成' : '挑戰失敗';
    document.getElementById('result-message').textContent =
      won ? level.boss.name + '已被擊敗！' : '勇者倒下了，再整備一下重新挑戰吧。';
    document.getElementById('destroyed-parts').innerHTML = '';
    document.getElementById('loot-list').innerHTML = '';

    if (state.destroyedParts.length) {
      state.destroyedParts.forEach(function (partId) {
        appendListItem('destroyed-parts', level.boss.parts[partId].name);
      });
    } else {
      appendListItem('destroyed-parts', '尚無部位破壞');
    }

    if (won) {
      appendListItem('loot-list', '金幣 × ' + state.rewardSummary.coins);
      state.rewardSummary.equipment.forEach(function (itemId) {
        appendListItem('loot-list', '裝備：' + config.equipment[itemId].name);
      });
      Object.keys(state.rewardSummary.materials).forEach(function (materialId) {
        var amount = state.rewardSummary.materials[materialId];
        appendListItem('loot-list', config.materials[materialId] + ' × ' + amount);
      });
    } else {
      appendListItem('loot-list', '未獲得寶物');
    }

    modal.hidden = false;
  }

  function appendListItem(listId, text) {
    var item = document.createElement('li');
    item.textContent = text;
    document.getElementById(listId).appendChild(item);
  }

  function setBattleLog(message, isImportant) {
    var battleLog = document.getElementById('battle-log');
    battleLog.textContent = message;
    battleLog.style.color = isImportant ? '#fff0c2' : '';
    battleLog.style.backgroundColor = isImportant ? 'rgba(126, 67, 45, 0.96)' : '';
    battleLog.style.borderColor = isImportant ? 'rgba(255, 190, 105, 0.9)' : '';
    battleLog.style.fontWeight = isImportant ? '800' : '';
    battleLog.style.boxShadow = isImportant ? '0 0 22px rgba(245, 153, 85, 0.55)' : '';
  }

  function onBossHit(skillId, damage, partWasBroken) {
    showDamage('boss', damage, skillId);
    playTimedClass(playerFighter, 'is-attacking', config.feedback.playerAttackMs);
    playTimedClass(battlefield, 'is-hit', config.feedback.bossFlashMs);
    playSound(partWasBroken ? 'partBreak' : skillId);

    var isPowerHit = skillId === 'heavy' || skillId === 'ultimate' || partWasBroken;
    if (isPowerHit) {
      var stopDuration = partWasBroken ? config.feedback.hitstopMs.partBreak : config.feedback.hitstopMs[skillId];
      playTimedClass(battlefield, 'is-hitstop', stopDuration);
      playTimedClass(battlefield, 'is-shaking', config.feedback.shakeMs);
    }
  }

  function onPlayerHit(damage) {
    showDamage('player', damage, 'bossAttack');
    playTimedClass(bossFighter, 'is-counterattacking', config.feedback.bossAttackMs);
    playSound('playerHit');
  }

  window.GameRenderer = {
    render: render,
    setBattleLog: setBattleLog,
    onBossHit: onBossHit,
    onPlayerHit: onPlayerHit,
    playSound: playSound,
    partIds: parts
  };
}());
