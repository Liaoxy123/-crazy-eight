# 嘉文疯狂八点❤️ - 部署指南

本项目已准备好部署到 GitHub 和 Vercel。

## 1. 推送到 GitHub

1. 在 GitHub 上创建一个新的仓库（例如 `crazy-eights`）。
2. 在本地终端运行以下命令（假设你已经安装了 Git）：

```bash
git init
git add .
git commit -m "Initial commit: 嘉文疯狂八点❤️"
git branch -M main
git remote add origin https://github.com/你的用户名/crazy-eights.git
git push -u origin main
```

## 2. 部署到 Vercel

1. 登录 [Vercel](https://vercel.com/)。
2. 点击 **"Add New"** -> **"Project"**。
3. 导入你刚刚创建的 GitHub 仓库。
4. 在 **Framework Preset** 中，Vercel 会自动检测到 **Vite**。
5. **构建设置 (Build Settings)**:
   - Build Command: `npm run build`
   - Output Directory: `dist`
6. **环境变量 (Environment Variables)** (如果将来使用 Gemini API):
   - 添加 `GEMINI_API_KEY`。
7. 点击 **"Deploy"**。

## 项目结构

- `src/App.tsx`: 游戏核心逻辑和 UI。
- `src/constants.ts`: 扑克牌常量和工具函数。
- `src/types.ts`: TypeScript 类型定义。
- `vite.config.ts`: Vite 配置。
