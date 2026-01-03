/**
 * Jest 测试环境设置
 */

const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// 模拟 Chrome Storage API
global.chrome = {
  storage: {
    local: {
      _data: {},
      get: jest.fn((key) => {
        return Promise.resolve({ [key]: global.chrome.storage.local._data[key] });
      }),
      set: jest.fn((obj) => {
        Object.assign(global.chrome.storage.local._data, obj);
        return Promise.resolve();
      }),
      remove: jest.fn((key) => {
        delete global.chrome.storage.local._data[key];
        return Promise.resolve();
      })
    }
  },
  runtime: {
    onInstalled: {
      addListener: jest.fn()
    },
    onMessage: {
      addListener: jest.fn()
    },
    getManifest: jest.fn(() => ({ version: '1.0.0' }))
  },
  action: {
    setBadgeText: jest.fn(),
    setBadgeBackgroundColor: jest.fn()
  },
  tabs: {
    create: jest.fn()
  }
};

// 重置存储数据
beforeEach(() => {
  global.chrome.storage.local._data = {};
  jest.clearAllMocks();
});

