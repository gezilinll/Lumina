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
  const langBtn = document.getElementById('langBtn');
  const languageSelect = document.getElementById('languageSelect');

  let settings = {};
  let currentLang = 'en';

  // 加载语言
  async function loadLanguage() {
    currentLang = await window.LuminaI18n.getLanguage();
    if (languageSelect) {
      languageSelect.value = currentLang;
    }
    await updateUI();
  }

  // 更新UI文本
  async function updateUI() {
    // 更新所有 data-i18n 元素
    document.querySelectorAll('[data-i18n]').forEach(async (el) => {
      const key = el.getAttribute('data-i18n');
      const text = await window.LuminaI18n.t(key, currentLang);
      if (el.tagName === 'INPUT' && el.type === 'text') {
        el.placeholder = text;
      } else {
        el.textContent = text;
      }
    });
  }

  // 切换语言
  async function changeLanguage(lang) {
    currentLang = lang;
    await window.LuminaI18n.setLanguage(lang);
    if (languageSelect) {
      languageSelect.value = lang;
    }
    await updateUI();
  }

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
    await renderRuleList(allowList, settings.allowList || [], 'allow');
    await renderRuleList(blockList, settings.blockList || [], 'block');
  }

  // 渲染规则列表
  async function renderRuleList(container, rules, type) {
    if (rules.length === 0) {
      const emptyText = await window.LuminaI18n.t('options.noRules', currentLang) || 'No rules';
      container.innerHTML = `<div class="empty-rules">${emptyText}</div>`;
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
    const savedText = await window.LuminaI18n.t('options.saved', currentLang);
    showStatus(savedText);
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
      await renderRuleList(allowList, settings.allowList, 'allow');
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
      await renderRuleList(blockList, settings.blockList, 'block');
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
      await renderRuleList(allowList, settings.allowList, 'allow');
    } else {
      settings.blockList.splice(index, 1);
      await renderRuleList(blockList, settings.blockList, 'block');
    }
    
    await saveSettings();
  });

  // 清除数据
  clearDataBtn.addEventListener('click', async () => {
    const confirmText = await window.LuminaI18n.t('options.clearDataConfirm', currentLang);
    const confirmed = confirm(confirmText);
    if (!confirmed) return;
    
    await chrome.storage.local.remove('highlights');
    const clearedText = await window.LuminaI18n.t('options.dataCleared', currentLang) || 'Data cleared';
    showStatus(clearedText);
  });

  // 语言切换
  if (langBtn) {
    langBtn.addEventListener('click', async () => {
      const newLang = currentLang === 'en' ? 'zh' : 'en';
      await changeLanguage(newLang);
    });
  }

  // 语言选择器
  if (languageSelect) {
    languageSelect.addEventListener('change', async (e) => {
      await changeLanguage(e.target.value);
    });
  }

  // 初始加载
  await loadLanguage();
  await loadSettings();
});
