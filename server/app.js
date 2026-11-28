const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser'); 
const dotenv = require('dotenv');
const app = express()

// .envファイルから環境変数を読み込む
dotenv.config(); 

// CORSの設定: 本番は Hosting の rewrite で同一オリジンになるので不要。ローカル開発(Vite の別ポート)だけ許可する
if (process.env.NODE_ENV !== 'production') {
  app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true
  }));
}

// JSONデータのパースを有効にする
app.use(express.json());

// cookie-parserの設定（これによりreq.cookiesにアクセス可能になる）
app.use(cookieParser());

const { killswitch } = require('./killswitch');
const routes = require('./routes'); // `routes.js`ファイルで定義されたルート群

// /api のレスポンスは CDN(Firebase Hosting)にキャッシュさせない
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
// 異常時に API を止める遮断スイッチ(Firestore の config/killswitch)
app.use('/api', killswitch);
app.use('/api', routes); // APIエンドポイントのベースパスを指定

module.exports = app;
