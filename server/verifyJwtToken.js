const jwt = require('jsonwebtoken');
const { SESSION_COOKIE_NAME } = require('./sessionCookie');

// JWTの検証
const verifyJwtToken = (req, res, next) => {
  const token = req.cookies[SESSION_COOKIE_NAME]; // CookieからJWTを取得

  if (!token) {
    // ゲストユーザーの場合はユーザー情報を設定せずに処理を続行
    return next();
    // return res.status(403).send({ message: 'No token provided!' });
  }
  // シークレットはリクエスト時に読む(読み込み時には Cloud Functions のシークレットが無い)
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => { // secretKeyは実際のJWT秘密鍵
    if (err) {
      return res.status(401).send({ message: 'Failed to authenticate token.' });
    }
    // ユーザー情報をreq.userに保存
    req.user = user;
    next();
  });
};

module.exports = verifyJwtToken;