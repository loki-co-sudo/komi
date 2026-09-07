# komi

税金・カード手数料込みの金額を計算する、モバイル向けPWA。

## 開発

Node.js 24を使用します。

```sh
npm ci
npm run dev
```

## 検証

```sh
npm run lint
npm test
npm run build
npm run test:e2e
```

## デプロイ

VercelにGitHubリポジトリをImportします。Framework PresetはVite、Build Commandは `npm run build`、Output Directoryは `dist`。環境変数・データベースは不要です。

参考: [VercelのViteガイド](https://vercel.com/docs/frameworks/frontend/vite)
