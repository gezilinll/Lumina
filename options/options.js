/**
 * Options 页面脚本
 */

// 工具函数已通过HTML按顺序加载
const { getSettings, saveSettings, exportData, importData, clearAllData } = window.LuminaStorage;

class OptionsManager {
  constructor() {
    this.settings = {};
    this.init();
  }

  async init() {
    this.settings = await getSettings();
    this.loadSettings();
    this.setupEventListeners();
  }

  loadSettings() {
    // 默认颜色
    const colorRadio = document.querySelector(`input[name="defaultColor"][value="${this.settings.defaultColor || 'yellow'}"]`);
    if (colorRadio) {
      colorRadio.checked = true;
    }

    // 自动高亮
    document.getElementById('autoHighlight').checked = this.settings.autoHighlight !== false;
  }

  setupEventListeners() {
    // 保存设置
    document.getElementById('save-btn').addEventListener('click', () => {
      this.saveSettings();
    });

    // 导出
    document.getElementById('export-all-btn').addEventListener('click', async () => {
      try {
        const data = await exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lumina-export-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        alert('导出成功！');
      } catch (e) {
        alert('导出失败: ' + e.message);
      }
    });

    // 导入
    document.getElementById('import-all-btn').addEventListener('click', () => {
      document.getElementById('import-file').click();
    });

    document.getElementById('import-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const success = await importData(text);
        if (success) {
          alert('导入成功！请刷新页面。');
          window.location.reload();
        } else {
          alert('导入失败，请检查文件格式');
        }
      } catch (e) {
        alert('导入失败: ' + e.message);
      }
    });

    // 清除所有数据
    document.getElementById('clear-all-btn').addEventListener('click', async () => {
      if (confirm('确定要清除所有数据吗？此操作不可恢复！')) {
        if (confirm('再次确认：确定要清除所有数据吗？')) {
          await clearAllData();
          alert('所有数据已清除');
          window.location.reload();
        }
      }
    });
  }

  async saveSettings() {
    const defaultColor = document.querySelector('input[name="defaultColor"]:checked')?.value || 'yellow';
    const autoHighlight = document.getElementById('autoHighlight').checked;

    await saveSettings({
      defaultColor,
      autoHighlight
    });

    alert('设置已保存！');
  }
}

// 初始化
const optionsManager = new OptionsManager();

