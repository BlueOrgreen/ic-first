import * as path from 'node:path';
import { defineConfig } from '@rspress/core';
import mermaid from 'rspress-plugin-mermaid';

export default defineConfig({
  root: path.join(__dirname, 'docs'),
  lang: 'zh',
  title: 'IC 数字后端学习文档',
  description: '面向 TS 全栈工程师转行 IC 数字后端的专题学习资料',
  plugins: [mermaid()],
  themeConfig: {
    lastUpdated: true,
    outline: {
      level: [2, 3],
    },
    search: true,
  },
});
