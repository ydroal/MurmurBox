import axios from 'axios';
import { API_BASE_URL } from '@/config';

// const axiosInstance = axios.create();

// ベースURLの設定
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true // HttpOnly Cookieをリクエストに自動で含める
});

// axiosのデフォルト設定
// インターセプターの設定
// axiosInstance.interceptors.request.use(config => {
//   console.log('リクエストが送信されました:', config);
//   return config;
// });

export default axiosInstance;
