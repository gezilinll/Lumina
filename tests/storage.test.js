/**
 * Storage 模块单元测试
 */

// 加载模块
const fs = require('fs');
const path = require('path');

// 加载 storage.js
const storageCode = fs.readFileSync(path.join(__dirname, '../utils/storage.js'), 'utf8');
eval(storageCode);

describe('LuminaStorage', () => {
  describe('normalizeURL', () => {
    test('应该移除查询参数', () => {
      const url = 'https://example.com/page?foo=bar&baz=qux';
      const result = window.LuminaStorage.normalizeURL(url);
      expect(result).toBe('https://example.com/page');
    });

    test('应该保留hash（用于SPA）', () => {
      const url = 'https://example.com/page#/section';
      const result = window.LuminaStorage.normalizeURL(url);
      expect(result).toBe('https://example.com/page#/section');
    });

    test('应该处理无效URL', () => {
      const url = 'invalid-url';
      const result = window.LuminaStorage.normalizeURL(url);
      expect(result).toBe('invalid-url');
    });
  });

  describe('saveHighlight', () => {
    test('应该保存高亮并生成ID', async () => {
      const highlight = {
        text: '测试文本',
        color: 'yellow',
        context: { prefix: '前缀', suffix: '后缀' }
      };
      
      const id = await window.LuminaStorage.saveHighlight('https://example.com', highlight);
      
      expect(id).toMatch(/^hl-\d+-[a-z0-9]+$/);
    });

    test('应该正确存储高亮数据', async () => {
      const highlight = {
        text: '测试文本',
        color: 'green'
      };
      
      await window.LuminaStorage.saveHighlight('https://example.com/page', highlight);
      
      const highlights = await window.LuminaStorage.getHighlightsByURL('https://example.com/page');
      expect(highlights).toHaveLength(1);
      expect(highlights[0].text).toBe('测试文本');
      expect(highlights[0].color).toBe('green');
    });
  });

  describe('deleteHighlight', () => {
    test('应该删除指定的高亮', async () => {
      const id = await window.LuminaStorage.saveHighlight('https://example.com', {
        text: '要删除的文本',
        color: 'blue'
      });
      
      await window.LuminaStorage.deleteHighlight('https://example.com', id);
      
      const highlights = await window.LuminaStorage.getHighlightsByURL('https://example.com');
      expect(highlights).toHaveLength(0);
    });
  });

  describe('updateHighlight', () => {
    test('应该更新高亮颜色', async () => {
      const id = await window.LuminaStorage.saveHighlight('https://example.com', {
        text: '测试',
        color: 'yellow'
      });
      
      await window.LuminaStorage.updateHighlight('https://example.com', id, { color: 'pink' });
      
      const highlights = await window.LuminaStorage.getHighlightsByURL('https://example.com');
      expect(highlights[0].color).toBe('pink');
    });
  });

  describe('getAllHighlights', () => {
    test('应该返回所有页面的高亮', async () => {
      await window.LuminaStorage.saveHighlight('https://example.com/page1', { text: '文本1', color: 'yellow' });
      await window.LuminaStorage.saveHighlight('https://example.com/page2', { text: '文本2', color: 'green' });
      
      const all = await window.LuminaStorage.getAllHighlights();
      
      expect(Object.keys(all)).toHaveLength(2);
    });
  });
});

