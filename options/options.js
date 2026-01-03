/**
 * Lumina - 设置页脚本
 */

document.addEventListener('DOMContentLoaded', async () => {
  const colorOptions = document.getElementById('colorOptions');
  const modeOptions = document.getElementById('modeOptions');
  const rulesSection = document.getElementById('rulesSection');
  const allowList = document.getElementById('allowList');
  const blockList = document.getElementById('blockList');
  const allowInput = document.getElementById('allowInput');
  const blockInput = document.getElementById('blockInput');
  const addAllowBtn = document.getElementById('addAllowBtn');
  const addBlockBtn = document.getElementById('addBlockBtn');
  const clearDataBtn = document.getElementById('clearDataBtn');
  const status = document.getElementById('status');

  let settings = {};

  // 加载设置
  async function loadSettings() {
    const result = await chrome.storage.local.get('settings');
    settings = result.settings || {
      defaultColor: 'yellow',
      enableMode: 'all',
      allowList: [],
      blockList: []
    };
    
    // 更新颜色选择
    const currentColor = settings.defaultColor || 'yellow';
    colorOptions.querySelectorAll('.color-option').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.color === currentColor);
    });
    
    // 更新模式选择
    const currentMode = settings.enableMode || 'all';
    modeOptions.querySelectorAll('.mode-option').forEach(opt => {
      opt.classList.toggle('selected', opt.dataset.mode === currentMode);
    });
    
    // 显示/隐藏规则区域
    rulesSection.classList.toggle('hidden', currentMode !== 'selective');
    
    // 渲染规则列表
    renderRuleList(allowList, settings.allowList || [], 'allow');
    renderRuleList(blockList, settings.blockList || [], 'block');
  }

  // 渲染规则列表
  function renderRuleList(container, rules, type) {
    if (rules.length === 0) {
      container.innerHTML = '<div class="empty-rules">暂无规则</div>';
      return;
    }
    
    container.innerHTML = rules.map((rule, index) => `
      <div class="rule-item">
        <span class="rule-text">${escapeHtml(rule)}</span>
        <button class="rule-delete" data-type="${type}" data-index="${index}">×</button>
      </div>
    `).join('');
  }

  // HTML转义
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 保存设置
  async function saveSettings() {
    await chrome.storage.local.set({ settings });
    showStatus('设置已保存');
  }

  // 显示状态
  function showStatus(message) {
    status.textContent = message;
    status.classList.add('show');
    setTimeout(() => {
      status.classList.remove('show');
    }, 2000);
  }

  // 颜色选择
  colorOptions.addEventListener('click', async (e) => {
    const btn = e.target.closest('.color-option');
    if (!btn) return;
    
    colorOptions.querySelectorAll('.color-option').forEach(b => {
      b.classList.remove('selected');
    });
    btn.classList.add('selected');
    
    settings.defaultColor = btn.dataset.color;
    await saveSettings();
  });

  // 模式选择
  modeOptions.addEventListener('click', async (e) => {
    const opt = e.target.closest('.mode-option');
    if (!opt) return;
    
    modeOptions.querySelectorAll('.mode-option').forEach(o => {
      o.classList.remove('selected');
    });
    opt.classList.add('selected');
    
    const mode = opt.dataset.mode;
    settings.enableMode = mode;
    
    // 显示/隐藏规则区域
    rulesSection.classList.toggle('hidden', mode !== 'selective');
    
    await saveSettings();
  });

  // 添加允许规则
  addAllowBtn.addEventListener('click', async () => {
    const value = allowInput.value.trim();
    if (!value) return;
    
    if (!settings.allowList) settings.allowList = [];
    if (!settings.allowList.includes(value)) {
      settings.allowList.push(value);
      await saveSettings();
      renderRuleList(allowList, settings.allowList, 'allow');
    }
    
    allowInput.value = '';
  });

  // 添加禁止规则
  addBlockBtn.addEventListener('click', async () => {
    const value = blockInput.value.trim();
    if (!value) return;
    
    if (!settings.blockList) settings.blockList = [];
    if (!settings.blockList.includes(value)) {
      settings.blockList.push(value);
      await saveSettings();
      renderRuleList(blockList, settings.blockList, 'block');
    }
    
    blockInput.value = '';
  });

  // 回车添加规则
  allowInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addAllowBtn.click();
  });
  
  blockInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addBlockBtn.click();
  });

  // 删除规则
  document.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('.rule-delete');
    if (!deleteBtn) return;
    
    const type = deleteBtn.dataset.type;
    const index = parseInt(deleteBtn.dataset.index);
    
    if (type === 'allow') {
      settings.allowList.splice(index, 1);
      renderRuleList(allowList, settings.allowList, 'allow');
    } else {
      settings.blockList.splice(index, 1);
      renderRuleList(blockList, settings.blockList, 'block');
    }
    
    await saveSettings();
  });

  // 清除数据
  clearDataBtn.addEventListener('click', async () => {
    const confirmed = confirm('确定要清除所有高亮数据吗？此操作不可恢复！');
    if (!confirmed) return;
    
    await chrome.storage.local.remove('highlights');
    showStatus('数据已清除');
  });

  // 初始加载
  await loadSettings();
});
