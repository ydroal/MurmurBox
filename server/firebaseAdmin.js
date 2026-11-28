const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const fs = require('fs');
const path = require('path');
// const serviceAccount = require('./config/firebaseAdminKey.json');

// Where the Firebase Admin Key is stored (dev fallback during the 1Password migration)
const firebaseKeyPath = path.resolve(__dirname, 'config', 'firebaseAdminKey.json');

let credential;

if (process.env.FIREBASE_ADMIN_KEY_JSON) {
  // ローカル開発: 環境変数(1Password)からキーを読む
  try {
    credential = cert(JSON.parse(process.env.FIREBASE_ADMIN_KEY_JSON));
  } catch (error) {
    // Do not log the value or the parser message: both may contain key material
    console.error('FIREBASE_ADMIN_KEY_JSON is not valid JSON.');
    process.exit(1);
  }
} else if (process.env.NODE_ENV !== 'production' && fs.existsSync(firebaseKeyPath)) {
  // ローカル開発の予備: ファイルからキーを読む
  credential = cert(require(firebaseKeyPath));
}
// どちらも無い場合(Cloud Functions 上、Emulator)は引数なしで初期化し、
// 実行環境のサービスアカウント(Application Default Credentials)を使う

// Initialize the Firebase Admin SDK
initializeApp(credential ? { credential } : undefined);

const db = getFirestore();

module.exports = {
  db,
  FieldValue,
  Timestamp
};
