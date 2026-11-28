// Firebase Hosting 経由で Cloud Functions に届く Cookie は __session だけ(それ以外は取り除かれる)
const SESSION_COOKIE_NAME = '__session';

module.exports = { SESSION_COOKIE_NAME };
