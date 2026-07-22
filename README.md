# 潘大团队 AI 投研分身

本目录是与 `apps/web` 完全隔离的静态页面，仅使用 HTML、CSS 和 JavaScript，不请求后端、不读取环境变量，也不会修改现有前端。

## 本地预览

```powershell
python -m http.server 4173 --directory vercel-demo
```

浏览器打开 `http://127.0.0.1:4173`。

## 部署到 Vercel

导入当前仓库后，将 **Root Directory** 设置为 `vercel-demo`，Framework Preset 选择 **Other**，Build Command 留空，Output Directory 留空。

## 交互功能

- 新建、搜索、切换、重命名、删除会话；数据保存在浏览器 `localStorage`
- 浅色、深色、跟随系统主题
- 快速、标准、深度三种研究模式
- 提交问题后分阶段生成研究反馈，可中途停止
- 点击正文来源编号定位右侧证据，点击证据卡查看来源片段
- 桌面三栏布局，平板与手机使用可关闭抽屉
- `/` 聚焦会话搜索，`Ctrl/Command + Enter` 提交问题
