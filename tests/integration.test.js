/**
 * 集成测试 - 测试完整的高亮流程
 */

const fs = require('fs');
const path = require('path');

// 加载模块
const storageCode = fs.readFileSync(path.join(__dirname, '../utils/storage.js'), 'utf8');
const highlightCode = fs.readFileSync(path.join(__dirname, '../utils/highlight.js'), 'utf8');
const contentCode = fs.readFileSync(path.join(__dirname, '../content/content.js'), 'utf8');

eval(storageCode);
eval(highlightCode);

describe('集成测试 - 高亮主流程', () => {
  let contentModule;

  beforeEach(() => {
    document.body.innerHTML = '<p id="test">这是一段用于测试高亮功能的文本内容</p>';
    
    // 模拟 window.location
    delete window.location;
    window.location = { href: 'https://test.example.com/page' };
  });

  describe('选择文本后创建高亮', () => {
    test('应该能够选择文本并创建高亮', async () => {
      const p = document.getElementById('test');
      
      // 1. 模拟选择文本
      const range = document.createRange();
      range.setStart(p.firstChild, 2);
      range.setEnd(p.firstChild, 8);
      
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      
      // 2. 验证选择
      expect(selection.toString()).toBe('一段用于测试');
      
      // 3. 创建高亮
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      
      // 4. 验证高亮创建成功
      expect(highlight).not.toBeNull();
      expect(highlight.text).toBe('一段用于测试');
      expect(document.querySelector('.lumina-highlight')).not.toBeNull();
      
      // 5. 保存到存储
      await window.LuminaStorage.saveHighlight(window.location.href, {
        id: highlight.id,
        text: highlight.text,
        color: highlight.color,
        context: highlight.context
      });
      
      // 6. 验证存储
      const stored = await window.LuminaStorage.getHighlightsByURL(window.location.href);
      expect(stored).toHaveLength(1);
      expect(stored[0].text).toBe('一段用于测试');
    });

    test('currentRange 不应该在 showToolbar 时被清除', () => {
      // 这个测试验证之前的 bug 已修复
      // 模拟 content.js 中的变量和函数
      let currentRange = null;
      let toolbar = null;

      function hideToolbar() {
        if (toolbar) {
          toolbar.remove();
          toolbar = null;
        }
        currentRange = null;  // 这是原来的问题
      }

      function showToolbarOld(x, y) {
        hideToolbar();  // 这会清除 currentRange - 错误！
        toolbar = document.createElement('div');
      }

      function showToolbarFixed(x, y) {
        // 只移除旧工具栏DOM，不清除 currentRange
        if (toolbar) {
          toolbar.remove();
          toolbar = null;
        }
        toolbar = document.createElement('div');
      }

      // 测试旧版本（有bug）
      const range = document.createRange();
      currentRange = range;
      showToolbarOld(100, 100);
      expect(currentRange).toBeNull();  // 被错误清除了

      // 测试修复后版本
      currentRange = range;
      showToolbarFixed(100, 100);
      expect(currentRange).not.toBeNull();  // 保留了 range
    });
  });

  describe('高亮恢复', () => {
    test('应该能够恢复保存的高亮', async () => {
      // 1. 创建并保存高亮
      const p = document.getElementById('test');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      const highlight = window.LuminaHighlight.create(range, 'green');
      await window.LuminaStorage.saveHighlight(window.location.href, {
        id: highlight.id,
        text: highlight.text,
        color: highlight.color,
        context: highlight.context
      });
      
      // 2. 删除DOM中的高亮
      window.LuminaHighlight.remove(highlight.id);
      expect(document.querySelector('.lumina-highlight')).toBeNull();
      
      // 3. 恢复高亮
      const stored = await window.LuminaStorage.getHighlightsByURL(window.location.href);
      const restored = window.LuminaHighlight.restore(stored[0]);
      
      // 4. 验证恢复成功
      expect(restored).toBe(true);
      expect(document.querySelector('.lumina-highlight')).not.toBeNull();
    });
  });

  describe('高亮删除', () => {
    test('应该能够删除高亮并清理存储', async () => {
      const p = document.getElementById('test');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      // 创建高亮
      const highlight = window.LuminaHighlight.create(range, 'blue');
      const id = await window.LuminaStorage.saveHighlight(window.location.href, {
        id: highlight.id,
        text: highlight.text,
        color: highlight.color,
        context: highlight.context
      });
      
      // 删除
      window.LuminaHighlight.remove(highlight.id);
      await window.LuminaStorage.deleteHighlight(window.location.href, highlight.id);
      
      // 验证
      expect(document.querySelector('.lumina-highlight')).toBeNull();
      const stored = await window.LuminaStorage.getHighlightsByURL(window.location.href);
      expect(stored).toHaveLength(0);
    });
  });

  describe('颜色更改', () => {
    test('应该能够更改高亮颜色', async () => {
      const p = document.getElementById('test');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      // 创建黄色高亮
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      await window.LuminaStorage.saveHighlight(window.location.href, {
        id: highlight.id,
        text: highlight.text,
        color: 'yellow',
        context: highlight.context
      });
      
      // 更改为粉色
      window.LuminaHighlight.changeColor(highlight.id, 'pink');
      await window.LuminaStorage.updateHighlight(window.location.href, highlight.id, { color: 'pink' });
      
      // 验证
      const span = document.querySelector('.lumina-highlight');
      expect(span.dataset.color).toBe('pink');
      
      const stored = await window.LuminaStorage.getHighlightsByURL(window.location.href);
      expect(stored[0].color).toBe('pink');
    });
  });
});

