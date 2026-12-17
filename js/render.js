(function () {
  'use strict';

  var config = window.GAME_CONFIG;
  var parts = Object.keys(config.boss.parts);
  var skillButtons = Array.prototype.slice.call(document.querySelectorAll('.skill-button'));
  var partButtons = Array.prototype.slice.call(document.querySelectorAll('.part-button'));
  var battlefield = document.querySelector('.battlefield');
  var hitTimeout;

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
      if (bossPercentage <= phase.percent) {
        phaseLabel = phase.label;
      }
      var marker = document.querySelectorAll('.health-threshold')[index];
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
      button.classList.toggle('is-selected', isSelected);
      button.classList.toggle('is-destroyed', isDestroyed);
      button.setAttribute('aria-pressed', String(isSelected));
      button.disabled = isDestroyed || state.result !== null;
      button.setAttribute('aria-label', (isSelected ? '鎖定' : '選擇') + config.boss.parts[partId].name + (isDestroyed ? '，已破壞' : ''));
      document.getElementById('part-state-' + partId).textContent = isDestroyed ? '已破壞' : (partId === 'head' ? '弱點' : '完整');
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
      config.rewards.forEach(function (reward) {
        appendListItem('loot-list', reward);
      });
      state.destroyedParts.forEach(function (partId) {
        appendListItem('loot-list', config.boss.parts[partId].loot);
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

  function setBattleLog(message) {
    document.getElementById('battle-log').textContent = message;
  }

  function flashBoss() {
    window.clearTimeout(hitTimeout);
    battlefield.classList.remove('is-hit');
    void battlefield.offsetWidth;
    battlefield.classList.add('is-hit');
    hitTimeout = window.setTimeout(function () {
      battlefield.classList.remove('is-hit');
    }, 300);
  }

  window.GameRenderer = {
    render: render,
    setBattleLog: setBattleLog,
    flashBoss: flashBoss,
    partIds: parts
  };
}());
