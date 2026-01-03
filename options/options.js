/**
 * Lumina v2 - 设置页脚本
 */

document.addEventListener('DOMContentLoaded', async () => {
  const colorOptions = document.getElementById('colorOptions');
  const clearDataBtn = document.getElementById('clearDataBtn');
  const status = document.getElementById('status');

  // 加载设置
  async function loadSettings() {
    const result = await chrome.storage.local.get('settings');
    const settings = result.settings || { defaultColor: 'yellow' };
    
    // 选中当前颜色
    const currentColor = settings.defaultColor || 'yellow';
    const colorBtn = colorOptions.querySelector(`[data-color="${currentColor}"]`);
    if (colorBtn) {
      colorBtn.classList.add('selected');
    }
  }

  // 保存设置
  async function saveSettings(settings) {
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
    
    // 更新UI
    colorOptions.querySelectorAll('.color-option').forEach(b => {
      b.classList.remove('selected');
    });
    btn.classList.add('selected');
    
    // 保存
    const result = await chrome.storage.local.get('settings');
    const settings = result.settings || {};
    settings.defaultColor = btn.dataset.color;
    await saveSettings(settings);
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

