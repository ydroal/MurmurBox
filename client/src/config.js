// API のベース URL。
// 本番ビルドは Firebase Hosting の rewrite(/api/** → 関数)で同一オリジンになるので /api に固定する。
// 開発時だけ環境変数(VITE_APP_API_ENDPOINT)を使う。
export const API_BASE_URL = import.meta.env.PROD ? '/api' : import.meta.env.VITE_APP_API_ENDPOINT;
