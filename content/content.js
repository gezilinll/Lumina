/**
 * Lumina v2 - 内容脚本
 * 处理页面上的高亮交互
 */

(function() {
  'use strict';

  // 状态变量
  let toolbar = null;
  let menu = null;
  let currentRange = null;
  let currentHighlightId = null;
  let isEnabled = true;

  // 颜色配置
  const COLORS = ['yellow', 'green', 'blue', 'pink'];

  /**
   * 初始化
   */
  async function init() {
    // 检查当前页面是否启用高亮功能
    isEnabled = await window.LuminaStorage.isURLEnabled(window.location.href);
    
    if (!isEnabled) {
      console.log('[Lumina] 当前页面已禁用高亮功能');
      return;
    }
    
    // 加载并恢复高亮
    await restoreHighlights();

    // 绑定事件
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('click', handleClick, true);

    console.log('[Lumina] 已初始化');
  }

  /**
   * 恢复页面上的高亮
   * @param {number} retryCount 重试次数
   */
  async function restoreHighlights(retryCount = 0) {
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 500;
    
    try {
      const highlights = await window.LuminaStorage.getHighlightsByURL(window.location.href);
      
      if (highlights.length === 0) return;
      
      let restored = 0;
      const failed = [];
      
      for (const highlight of highlights) {
        if (window.LuminaHighlight.restore(highlight)) {
          restored++;
        } else {
          failed.push(highlight);
        }
      }
      
      console.log(`[Lumina] 恢复高亮: ${restored}/${highlights.length} 成功`);
      
      // 如果有失败的且还有重试次数，延迟重试
      if (failed.length > 0 && retryCount < MAX_RETRIES) {
        console.log(`[Lumina] ${failed.length} 个高亮恢复失败，${RETRY_DELAY}ms后重试...`);
        setTimeout(() => {
          for (const highlight of failed) {
            if (window.LuminaHighlight.restore(highlight)) {
              console.log(`[Lumina] 重试成功: ${highlight.text.substring(0, 20)}...`);
            }
          }
        }, RETRY_DELAY);
      }
    } catch (e) {
      console.error('[Lumina] 恢复高亮失败:', e);
    }
  }

  /**
   * 处理鼠标抬起事件
   */
  function handleMouseUp(e) {
    // 忽略工具栏和菜单内的事件
    if (isInLuminaUI(e.target)) {
      return;
    }

    // 延迟处理，确保选择完成
    setTimeout(async () => {
      const selection = window.getSelection();
      
      if (!selection || selection.isCollapsed) {
        return;
      }
      
      const text = selection.toString().trim();
      if (!text) {
        return;
      }
      
      // 检查是否在已高亮区域内
      const range = selection.getRangeAt(0);
      const overlapping = window.LuminaHighlight.getOverlappingHighlights(range);
      
      // 保存当前range
      currentRange = range.cloneRange();
      
      // 显示工具栏
      await showToolbar(e.clientX, e.clientY);
    }, 10);
  }

  /**
   * 处理鼠标按下事件
   */
  function handleMouseDown(e) {
    // 如果点击在高亮文本上，不要隐藏菜单（让handleClick处理）
    if (e.target.closest('.lumina-highlight')) {
      return;
    }
    
    // 如果点击在UI外部，隐藏UI
    if (!isInLuminaUI(e.target)) {
      hideToolbar();
      hideMenu();
    }
  }

  /**
   * 处理点击事件（用于高亮交互）
   */
  function handleClick(e) {
    const highlightEl = e.target.closest('.lumina-highlight');
    
    if (highlightEl && !isInLuminaUI(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      
      currentHighlightId = highlightEl.dataset.highlightId;
      showMenu(e.clientX, e.clientY);
    }
  }

  /**
   * 检查元素是否在Lumina UI内
   */
  function isInLuminaUI(element) {
    return element && (
      element.closest('.lumina-toolbar') || 
      element.closest('.lumina-menu')
    );
  }

  /**
   * 显示工具栏
   */
  async function showToolbar(x, y) {
    // 只移除旧工具栏DOM，不清除currentRange
    if (toolbar) {
      toolbar.remove();
      toolbar = null;
    }
    hideMenu();

    toolbar = document.createElement('div');
    toolbar.className = 'lumina-toolbar';
    
    // 颜色按钮
    COLORS.forEach(color => {
      const btn = document.createElement('button');
      btn.className = 'lumina-color-btn';
      btn.dataset.color = color;
      btn.style.backgroundColor = window.LuminaHighlight.COLORS[color];
      btn.title = color;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        createHighlight(color);
      });
      toolbar.appendChild(btn);
    });

    // 取消按钮
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'lumina-cancel-btn';
    cancelBtn.textContent = '✕';
    // 异步获取语言，但这里先使用默认值
    const lang = await window.LuminaI18n.getLanguage();
    cancelBtn.title = window.LuminaI18n.tSync('content.cancel', lang);
    cancelBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideToolbar();
      window.getSelection().removeAllRanges();
    });
    toolbar.appendChild(cancelBtn);

    // 定位
    toolbar.style.left = `${x}px`;
    toolbar.style.top = `${y - 50}px`;

    document.body.appendChild(toolbar);

    // 确保在视口内
    requestAnimationFrame(() => {
      const rect = toolbar.getBoundingClientRect();
      if (rect.right > window.innerWidth) {
        toolbar.style.left = `${window.innerWidth - rect.width - 10}px`;
      }
      if (rect.top < 0) {
        toolbar.style.top = `${y + 20}px`;
      }
    });
  }

  /**
   * 隐藏工具栏
   */
  function hideToolbar() {
    if (toolbar) {
      toolbar.remove();
      toolbar = null;
    }
    currentRange = null;
  }

  /**
   * 显示高亮菜单
   */
  async function showMenu(x, y) {
    hideToolbar();
    
    // 保存当前高亮ID（因为hideMenu会清除它）
    const savedHighlightId = currentHighlightId;
    hideMenu();
    currentHighlightId = savedHighlightId;

    // 获取当前语言
    const lang = await window.LuminaI18n.getLanguage();

    menu = document.createElement('div');
    menu.className = 'lumina-menu';

    // 颜色选择区
    const colorSection = document.createElement('div');
    colorSection.className = 'lumina-menu-section';
    
    const colorLabel = document.createElement('span');
    colorLabel.className = 'lumina-menu-label';
    colorLabel.textContent = window.LuminaI18n.tSync('content.color', lang);
    colorSection.appendChild(colorLabel);

    const colorBtns = document.createElement('div');
    colorBtns.className = 'lumina-color-options';
    
    COLORS.forEach(color => {
      const btn = document.createElement('button');
      btn.className = 'lumina-color-option';
      btn.dataset.color = color;
      btn.style.backgroundColor = window.LuminaHighlight.COLORS[color];
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        changeHighlightColor(color);
      });
      colorBtns.appendChild(btn);
    });
    colorSection.appendChild(colorBtns);
    menu.appendChild(colorSection);

    // 分隔线
    const divider = document.createElement('div');
    divider.className = 'lumina-menu-divider';
    menu.appendChild(divider);

    // 删除按钮
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'lumina-menu-btn lumina-delete-btn';
    const deleteText = window.LuminaI18n.tSync('content.delete', lang);
    deleteBtn.innerHTML = `🗑️ ${deleteText}`;
    deleteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteHighlight();
    });
    menu.appendChild(deleteBtn);

    // 定位
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;

    document.body.appendChild(menu);

    // 确保在视口内
    requestAnimationFrame(() => {
      const rect = menu.getBoundingClientRect();
      if (rect.right > window.innerWidth) {
        menu.style.left = `${window.innerWidth - rect.width - 10}px`;
      }
      if (rect.bottom > window.innerHeight) {
        menu.style.top = `${y - rect.height}px`;
      }
    });
  }

  /**
   * 隐藏菜单
   */
  function hideMenu() {
    if (menu) {
      menu.remove();
      menu = null;
    }
    currentHighlightId = null;
  }

  /**
   * 创建高亮
   */
  async function createHighlight(color) {
    if (!currentRange) {
      console.warn('[Lumina] 没有选中的文本范围');
      hideToolbar();
      return;
    }

    try {
      // 检测并处理重叠
      const overlapping = window.LuminaHighlight.getOverlappingHighlights(currentRange);
      
      for (const id of overlapping) {
        window.LuminaHighlight.remove(id);
        await window.LuminaStorage.deleteHighlight(window.location.href, id);
      }

      // 创建新高亮
      const result = window.LuminaHighlight.create(currentRange, color);
      
      if (result) {
        // 保存到存储
        await window.LuminaStorage.saveHighlight(window.location.href, {
          id: result.id,
          text: result.text,
          color: result.color,
          context: result.context
        });
        
        console.log('[Lumina] 高亮已创建:', result.id);
      }
    } catch (e) {
      console.error('[Lumina] 创建高亮失败:', e);
    }

    // 清理
    window.getSelection().removeAllRanges();
    hideToolbar();
  }

  /**
   * 修改高亮颜色
   */
  async function changeHighlightColor(color) {
    if (!currentHighlightId) {
      console.warn('[Lumina] 没有当前高亮ID');
      return;
    }

    try {
      const success = window.LuminaHighlight.changeColor(currentHighlightId, color);
      if (!success) {
        console.warn('[Lumina] 未找到高亮元素，ID:', currentHighlightId);
        return;
      }
      
      await window.LuminaStorage.updateHighlight(window.location.href, currentHighlightId, { color });
      console.log('[Lumina] 颜色已更改:', currentHighlightId, '->', color);
    } catch (e) {
      console.error('[Lumina] 修改颜色失败:', e);
    }

    hideMenu();
  }

  /**
   * 删除高亮
   */
  async function deleteHighlight() {
    if (!currentHighlightId) return;

    try {
      window.LuminaHighlight.remove(currentHighlightId);
      await window.LuminaStorage.deleteHighlight(window.location.href, currentHighlightId);
      console.log('[Lumina] 高亮已删除:', currentHighlightId);
    } catch (e) {
      console.error('[Lumina] 删除高亮失败:', e);
    }

    hideMenu();
  }

  /**
   * 等待页面内容稳定后初始化
   * 对于SPA和动态内容页面，需要延迟恢复高亮
   */
  function delayedInit() {
    // 延迟执行，等待动态内容加载
    setTimeout(init, 300);
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', delayedInit);
  } else {
    delayedInit();
  }
})();

