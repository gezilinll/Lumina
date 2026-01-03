/**
 * Highlight 模块单元测试
 */

const fs = require('fs');
const path = require('path');

// 加载 highlight.js
const highlightCode = fs.readFileSync(path.join(__dirname, '../utils/highlight.js'), 'utf8');
eval(highlightCode);

describe('LuminaHighlight', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('COLORS', () => {
    test('应该包含4种颜色', () => {
      expect(Object.keys(window.LuminaHighlight.COLORS)).toHaveLength(4);
      expect(window.LuminaHighlight.COLORS.yellow).toBe('#FFEB3B');
      expect(window.LuminaHighlight.COLORS.green).toBe('#4CAF50');
      expect(window.LuminaHighlight.COLORS.blue).toBe('#2196F3');
      expect(window.LuminaHighlight.COLORS.pink).toBe('#E91E63');
    });
  });

  describe('getTextNodesInRange', () => {
    test('应该获取单个文本节点', () => {
      document.body.innerHTML = '<p>这是测试文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      const nodes = window.LuminaHighlight.getTextNodesInRange(range);
      
      expect(nodes).toHaveLength(1);
    });

    test('应该获取跨节点的文本节点', () => {
      document.body.innerHTML = '<p>普通文本<strong>加粗文本</strong>更多文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 2);
      range.setEnd(p.querySelector('strong').firstChild, 2);
      
      const nodes = window.LuminaHighlight.getTextNodesInRange(range);
      
      expect(nodes.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('create', () => {
    test('应该创建普通文本高亮', () => {
      document.body.innerHTML = '<p>这是一段普通的测试文本内容</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 2);
      range.setEnd(p.firstChild, 8);
      
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      
      expect(highlight).not.toBeNull();
      expect(highlight.text).toBe('一段普通的测');
      expect(highlight.color).toBe('yellow');
      expect(document.querySelector('.lumina-highlight')).not.toBeNull();
    });

    test('应该创建跨节点高亮', () => {
      document.body.innerHTML = '<p>普通文本<strong>加粗文本</strong>更多</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 2);
      range.setEnd(p.querySelector('strong').firstChild, 2);
      
      const highlight = window.LuminaHighlight.create(range, 'green');
      
      expect(highlight).not.toBeNull();
      const spans = document.querySelectorAll('.lumina-highlight');
      expect(spans.length).toBeGreaterThanOrEqual(2);
    });

    test('应该生成唯一ID', () => {
      document.body.innerHTML = '<p>测试文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      const highlight = window.LuminaHighlight.create(range, 'blue');
      
      expect(highlight.id).toMatch(/^hl-\d+-[a-z0-9]+$/);
    });
  });

  describe('remove', () => {
    test('应该删除高亮并恢复文本', () => {
      document.body.innerHTML = '<p>这是测试文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      expect(document.querySelector('.lumina-highlight')).not.toBeNull();
      
      window.LuminaHighlight.remove(highlight.id);
      
      expect(document.querySelector('.lumina-highlight')).toBeNull();
      expect(p.textContent).toBe('这是测试文本');
    });

    test('应该删除多个span的高亮', () => {
      document.body.innerHTML = '<p>普通<strong>加粗</strong>文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.querySelector('strong').firstChild, 2);
      
      const highlight = window.LuminaHighlight.create(range, 'green');
      const spansCount = document.querySelectorAll('.lumina-highlight').length;
      expect(spansCount).toBeGreaterThanOrEqual(2);
      
      window.LuminaHighlight.remove(highlight.id);
      
      expect(document.querySelector('.lumina-highlight')).toBeNull();
    });
  });

  describe('changeColor', () => {
    test('应该更改高亮颜色', () => {
      document.body.innerHTML = '<p>测试文本</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 4);
      
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      
      window.LuminaHighlight.changeColor(highlight.id, 'pink');
      
      const span = document.querySelector('.lumina-highlight');
      expect(span.dataset.color).toBe('pink');
      expect(span.style.backgroundColor).toBe('rgb(233, 30, 99)');
    });
  });

  describe('getOverlappingHighlights', () => {
    test('应该检测重叠的高亮', () => {
      document.body.innerHTML = '<p>这是一段测试文本内容</p>';
      const p = document.querySelector('p');
      
      // 创建第一个高亮
      const range1 = document.createRange();
      range1.setStart(p.firstChild, 2);
      range1.setEnd(p.firstChild, 6);
      window.LuminaHighlight.create(range1, 'yellow');
      
      // 检测与已高亮区域重叠的范围
      const highlightSpan = document.querySelector('.lumina-highlight');
      const range2 = document.createRange();
      range2.setStart(highlightSpan.firstChild, 0);
      range2.setEnd(highlightSpan.firstChild, 2);
      
      const overlapping = window.LuminaHighlight.getOverlappingHighlights(range2);
      
      expect(overlapping.length).toBe(1);
    });
  });

  describe('getContext', () => {
    test('应该提取上下文', () => {
      document.body.innerHTML = '<p>前面的内容这是高亮区域后面的内容</p>';
      const p = document.querySelector('p');
      const range = document.createRange();
      range.setStart(p.firstChild, 5);
      range.setEnd(p.firstChild, 11);
      
      const highlight = window.LuminaHighlight.create(range, 'yellow');
      
      expect(highlight.context.prefix).toContain('前面');
      expect(highlight.context.suffix).toContain('后面');
    });
  });
});

