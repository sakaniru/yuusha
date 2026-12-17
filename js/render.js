(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var parts = Object.keys(config.boss.parts);
  var skillButtons = Array.prototype.slice.call(document.querySelectorAll('.skill-button'));
  var partButtons = Array.prototype.slice.call(document.querySelectorAll('.part-button'));
  var thresholdMarkers = Array.prototype.slice.call(document.querySelectorAll('.health-threshold'));
  var battlefield = document.querySelector('.battlefield');
  var playerFighter = document.getElementById('player-fighter');
  var bossFighter = document.getElementById('boss-fighter');
  var soundToggle = document.getElementById('sound-toggle');
  var effectTimers = Object.create(null);
  var originalPartIcons = {};
  var AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  var audioContext = null;
  var activeOscillators = [];
  var soundEnabled = false;

  partButtons.forEach(function (button) {
    var partId = button.getAttribute('data-part');
    originalPartIcons[partId] = button.querySelector('.part-icon').textContent;
  });

  playerFighter.querySelector('.player-token').style.setProperty('--attack-duration', config.feedback.playerAttackMs + 'ms');
  playerFighter.querySelector('.fighter-shadow').style.setProperty('--attack-duration', config.feedback.playerAttackMs + 'ms');
  bossFighter.querySelector('.boss-token').style.setProperty('--attack-duration', config.feedback.bossAttackMs + 'ms');
  bossFighter.querySelector('.fighter-shadow').style.setProperty('--attack-duration', config.feedback.bossAttackMs + 'ms');
  bossFighter.querySelector('.boss-token').style.setProperty('--flash-duration', config.feedback.bossFlashMs + 'ms');
  battlefield.style.setProperty('--shake-duration', config.feedback.shakeMs + 'ms');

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

  function render(state) {
    var bossHealthText = document.getElementById('boss-health-text');
    var playerHealthText = document.getElementById('player-health-text');
    var bossPercentage = state.bossHp / config.boss.maxHp * 100;
    var phaseLabel = '第一階段';

    config.boss.phaseThresholds.forEach(function (phase, index) {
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
      config.boss.maxHp,
      ''
    );
    setHealth(
      document.getElementById('player-health-fill'),
      document.getElementById('player-health-bar'),
      playerHealthText,
      state.playerHp,
      config.player.maxHp,
      'HP'
    );
    document.getElementById('boss-phase').textContent = phaseLabel;
    document.getElementById('boss-level').textContent = 'LV. ' + config.boss.level;
    document.getElementById('player-level').textContent = 'LV. ' + config.player.level;
    document.getElementById('boss-status').textContent = '鎖定中：' + config.boss.parts[state.selectedPart].name;
    document.getElementById('player-fighter').querySelector('.fighter-status').textContent =
      state.playerHp / config.player.maxHp * 100 <= config.player.criticalHpPercent ? '狀態危急' : '蓄勢待發';

    partButtons.forEach(function (button) {
      var partId = button.getAttribute('data-part');
      var isDestroyed = state.destroyedParts.indexOf(partId) !== -1;
      var isSelected = state.selectedPart === partId;
      var icon = button.querySelector('.part-icon');
      button.classList.toggle('is-selected', isSelected);
      button.classList.toggle('is-destroyed', isDestroyed);
      button.style.filter = isDestroyed ? 'grayscale(1)' : '';
      icon.textContent = isDestroyed ? '╳' : originalPartIcons[partId];
      button.setAttribute('aria-pressed', String(isSelected));
      button.disabled = isDestroyed || state.result !== null;
      button.setAttribute('aria-label', (isSelected ? '鎖定' : '選擇') + config.boss.parts[partId].name + (isDestroyed ? '，已破壞' : ''));
      document.getElementById('part-state-' + partId).textContent =
        isDestroyed ? '已破壞 ✕' : (partId === config.boss.defaultTarget ? '弱點' : '完整');
    });

    skillButtons.forEach(function (button) {
      var skillId = button.getAttribute('data-skill');
      var skill = config.skills[skillId];
      var remaining = Math.max(0, state.cooldowns[skillId] - Date.now());
      var cooldown = skill.cooldownMs;
      var mask = button.querySelector('.cooldown-mask');
      var label = button.querySelector('.cooldown-label');
      button.disabled = state.result !== null || remaining > 0;
      button.setAttribute('aria-label', skill.name + '，造成 ' + skill.damage + ' 點傷害' + (remaining > 0 ? '，冷卻中' : ''));
      button.classList.toggle('is-cooling', remaining > 0);
      mask.style.setProperty('--cooldown-progress', (remaining / cooldown * 100) + '%');
      label.textContent = remaining > 0 ? (remaining / 1000).toFixed(1) + 's' : '';
    });

    if (state.result && document.getElementById('result-modal').hidden) {
      showResult(state);
    }
  }

  function showResult(state) {
    var won = state.result === 'win';
    var modal = document.getElementById('result-modal');
    document.getElementById('result-title').textContent = won ? '討伐完成' : '挑戰失敗';
    document.getElementById('result-message').textContent = won ? '熔岩巨龍已被擊敗！' : '勇者倒下了，再整備一下重新挑戰吧。';
    document.getElementById('destroyed-parts').innerHTML = '';
    document.getElementById('loot-list').innerHTML = '';

    if (state.destroyedParts.length) {
      state.destroyedParts.forEach(function (partId) {
        appendListItem('destroyed-parts', config.boss.parts[partId].name);
      });
    } else {
      appendListItem('destroyed-parts', '尚無部位破壞');
    }

    if (won) {
      config.lootTable.victory.forEach(function (reward) {
        appendListItem('loot-list', reward);
      });
      state.destroyedParts.forEach(function (partId) {
        config.lootTable.parts[partId].forEach(function (reward) {
          appendListItem('loot-list', reward);
        });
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
