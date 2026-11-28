// Cloud Functions(第 2 世代)のエントリポイント。Express の app を関数 `api` として公開する。
// Firebase Hosting の rewrite(/api/** → api)から呼ばれる。
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const DEEPL_API_KEY = defineSecret('DEEPL_API_KEY');
const JWT_SECRET = defineSecret('JWT_SECRET');

const app = require('./app');

exports.api = onRequest(
  {
    region: 'europe-west3', // Firestore と同じリージョン
    secrets: [DEEPL_API_KEY, JWT_SECRET],
    // 課金の上限を兼ねる。公開時は 1。テストユーザーを入れる段階で 2 に上げて再デプロイする
    maxInstances: 1,
    concurrency: 80,
    memory: '256MiB',
    timeoutSeconds: 60
  },
  app
);
