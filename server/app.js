const express = require('express');
const admin = require('firebase-admin');
// const serviceAccount = require('./path/to/your-service-account-file.json');
const cors = require('cors');
const cookieParser = require('cookie-parser'); 
const dotenv = require('dotenv');
const path = require('path');
const app = express()

// .envファイルから環境変数を読み込む
dotenv.config(); 

const port = process.env.PORT || 3000; // Herokuでポートは動的に設定される

// CORSの設定
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? ['https://murmurbox-7794a48dc19f.herokuapp.com']
  : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// JSONデータのパースを有効にする
app.use(express.json());

// cookie-parserの設定（これによりreq.cookiesにアクセス可能になる）
app.use(cookieParser());

// 本番環境の場合のみ、dist/フォルダの静的ファイルを配信
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
}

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

  // ワイルドカードルートを APIルートの後に配置
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

// ルーティング設定
// app.get('/', (req, res) => {
//   res.send('Hello World!')
// })

// サーバーの起動(テストから require したときは起動しない)
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
  })
}

module.exports = app;