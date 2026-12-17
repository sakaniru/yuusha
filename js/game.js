(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var partButtons = document.querySelectorAll('.part-button');
  var skillButtons = document.querySelectorAll('.skill-button');
  var state;

  function createInitialState() {
    var partHealth = {};
    Object.keys(config.boss.parts).forEach(function (partId) {
      partHealth[partId] = config.boss.parts[partId].maxHp;
    });

    return {
      bossHp: config.boss.maxHp,
      playerHp: config.player.maxHp,
      partHealth: partHealth,
      destroyedParts: [],
      selectedPart: config.boss.defaultTarget,
      cooldowns: { attack: 0, heavy: 0, ultimate: 0 },
      result: null
    };
  }

  function selectPart(partId) {
    if (state.result || state.destroyedParts.indexOf(partId) !== -1) {
      return;
    }

    state.selectedPart = partId;
    window.GameRenderer.setBattleLog('已鎖定' + config.boss.parts[partId].name + '，選擇技能發動攻擊。');
    render();
  }

  function useSkill(skillId) {
    var now = Date.now();
    var skill = config.skills[skillId];

    if (!skill || state.result || state.cooldowns[skillId] > now) {
      return;
    }

    var part = config.boss.parts[state.selectedPart];
    var damage = Math.round(skill.damage * part.damageMultiplier);
    state.cooldowns[skillId] = now + skill.cooldownMs;
    state.bossHp = Math.max(0, state.bossHp - damage);
    state.partHealth[state.selectedPart] = Math.max(0, state.partHealth[state.selectedPart] - damage);

    if (state.partHealth[state.selectedPart] === 0 && state.destroyedParts.indexOf(state.selectedPart) === -1) {
      state.destroyedParts.push(state.selectedPart);
      window.GameRenderer.setBattleLog(part.name + '破壞！造成 ' + damage + ' 點傷害。');
      var nextTarget = Object.keys(config.boss.parts).find(function (partId) {
        return state.destroyedParts.indexOf(partId) === -1;
      });
      if (nextTarget) {
        state.selectedPart = nextTarget;
      }
    } else {
      window.GameRenderer.setBattleLog('對' + part.name + '造成 ' + damage + ' 點傷害！');
    }

    window.GameRenderer.flashBoss();

    if (state.bossHp === 0) {
      state.result = 'win';
    } else {
      state.playerHp = Math.max(0, state.playerHp - config.player.counterDamage);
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
  window.setInterval(render, config.renderIntervalMs);
}());
