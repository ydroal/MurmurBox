const { db } = require('./firebaseAdmin');

// Firestore の config/killswitch の enabled が true なら、API を 503 で止める。
// 毎回読むと費用がかかるので、結果を短時間メモリに持つ。
const CACHE_MS = 10 * 1000;
let cache = { enabled: false, checkedAt: 0 };

async function isKillswitchOn(now = Date.now()) {
  if (now - cache.checkedAt < CACHE_MS) return cache.enabled;
  try {
    const doc = await db.collection('config').doc('killswitch').get();
    cache = { enabled: doc.exists && doc.data().enabled === true, checkedAt: now };
  } catch (error) {
    // 読めないときは止めずに通す(可用性を優先)。次のリクエストで再試行する
    console.error('Failed to read killswitch:', error.code || error.message);
    cache = { enabled: false, checkedAt: 0 };
  }
  return cache.enabled;
}

// ローカル開発用: SKIP_KILLSWITCH=1 のときは遮断スイッチを通さない。
// 本番(NODE_ENV=production)では、この変数が設定されていても無効にする
function isSkipped() {
  return process.env.NODE_ENV !== 'production' && process.env.SKIP_KILLSWITCH === '1';
}

function killswitch(req, res, next) {
  if (isSkipped()) return next();
  isKillswitchOn()
    .then(on => (on ? res.status(503).json({ message: 'Service temporarily unavailable' }) : next()))
    .catch(next);
}

// テスト用: キャッシュを捨てる
function resetKillswitchCache() {
  cache = { enabled: false, checkedAt: 0 };
}

module.exports = { killswitch, isKillswitchOn, resetKillswitchCache };
