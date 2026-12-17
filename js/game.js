(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var partButtons = document.querySelectorAll('.part-button');
  var skillButtons = document.querySelectorAll('.skill-button');
  var state;

  function createInitialState() {
    var cooldowns = {};
    Object.keys(config.skills).forEach(function (skillId) {
      cooldowns[skillId] = 0;
    });

    return {
      bossHp: config.boss.maxHp,
      playerHp: config.player.maxHp,
      destroyedParts: [],
      triggeredThresholds: [],
      selectedPart: config.boss.defaultTarget,
      cooldowns: cooldowns,
      nextBossAttackAt: Date.now() + config.boss.attackIntervalMs,
      result: null
    };
  }

  function selectPart(partId) {
    if (!config.boss.parts[partId] || state.result || state.destroyedParts.indexOf(partId) !== -1) {
      return;
    }

    state.selectedPart = partId;
    window.GameRenderer.setBattleLog('已鎖定' + config.boss.parts[partId].name + '，選擇技能發動攻擊。');
    render();
  }

  function firstAvailablePart() {
    return Object.keys(config.boss.parts).find(function (partId) {
      return state.destroyedParts.indexOf(partId) === -1;
    }) || null;
  }

  function processPartBreakThresholds(previousBossHp) {
    var brokenNames = [];

    config.boss.phaseThresholds.forEach(function (threshold) {
      var thresholdHp = config.boss.maxHp * threshold.percent / 100;
      var alreadyTriggered = state.triggeredThresholds.indexOf(threshold.percent) !== -1;
      if (alreadyTriggered || previousBossHp < thresholdHp || state.bossHp >= thresholdHp) {
        return;
      }

      state.triggeredThresholds.push(threshold.percent);
      var partId = state.selectedPart;
      if (state.destroyedParts.indexOf(partId) !== -1) {
        partId = firstAvailablePart();
      }
      if (!partId) {
        return;
      }

      state.destroyedParts.push(partId);
      brokenNames.push(config.boss.parts[partId].name);
      if (state.selectedPart === partId) {
        state.selectedPart = firstAvailablePart() || partId;
      }
    });

    if (brokenNames.length) {
      window.GameRenderer.setBattleLog('部位破壞！' + brokenNames.join('、') + '已破壞。', true);
    }

    return brokenNames.length > 0;
  }

  function useSkill(skillId) {
    var now = Date.now();
    var skill = config.skills[skillId];

    if (!skill || state.result || state.cooldowns[skillId] > now) {
      return;
    }

    var previousBossHp = state.bossHp;
    state.cooldowns[skillId] = now + skill.cooldownMs;
    state.bossHp = Math.max(0, state.bossHp - skill.damage);
    var brokePart = processPartBreakThresholds(previousBossHp);
    if (!brokePart) {
      window.GameRenderer.setBattleLog('對熔岩巨龍造成 ' + skill.damage + ' 點傷害！');
    }

    window.GameRenderer.onBossHit(skillId, skill.damage, brokePart);

    if (state.bossHp === 0) {
      state.result = 'win';
      window.GameRenderer.playSound('victory');
    }

    render();
  }

  function tick() {
    if (!state.result && Date.now() >= state.nextBossAttackAt) {
      state.nextBossAttackAt = Date.now() + config.boss.attackIntervalMs;
      state.playerHp = Math.max(0, state.playerHp - config.boss.attackDamage);
      window.GameRenderer.onPlayerHit(config.boss.attackDamage);
      window.GameRenderer.setBattleLog(
        '熔岩巨龍發動反擊！你受到 ' + config.boss.attackDamage + ' 點傷害。'
      );
      if (state.playerHp === 0) {
        state.result = 'lose';
      }
    }
    render();
  }

  function render() {
    window.GameRenderer.render(state);
  }

  function restart() {
    state = createInitialState();
    document.getElementById('result-modal').hidden = true;
    window.GameRenderer.setBattleLog('選擇部位，再使用技能發動攻擊。');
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

  document.getElementById('replay-button').addEventListener('click', restart);

  state = createInitialState();
  render();
  window.setInterval(tick, config.renderIntervalMs);
}());
