// トークン取得
import axios from 'axios';
import { useAuthStore } from '@/stores/auth';
import { normalizeHost } from '@/api/peertube';

const API = axios.create();

function hostOfUrl(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

API.interceptors.request.use((config) => {
  const auth = useAuthStore();
  const token = auth.accessToken;
  // Don't attach a token we know is expired: the upload flow refreshes it
  // before uploading, but public list requests (Tab2) have no refresh path and
  // would otherwise get a 401 purely because of a stale header.
  const expired = auth.expiresAt !== null && Date.now() >= auth.expiresAt;
  // Only attach the bearer token to requests for the instance the user logged
  // into. The video list can target any selected instance, so a global token
  // would otherwise leak to (possibly malicious) third-party instances.
  if (token && auth.host && !expired) {
    const target = hostOfUrl(config.url) ?? hostOfUrl(config.baseURL);
    if (target && target === normalizeHost(auth.host).toLowerCase()) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// パスワード変更やサーバー更新でトークンが無効化されると、有効期限内でも401が
// 返り、公開動画の一覧まで見られなくなる。その場合はトークン無しでやり直す。
API.interceptors.response.use(undefined, (error: unknown) => {
  if (
    axios.isAxiosError(error) &&
    error.response?.status === 401 &&
    error.config?.headers.Authorization
  ) {
    error.config.headers.delete('Authorization');
    // API ではなく axios を使い、上のインターセプターで再び付くのを避ける
    return axios.request(error.config);
  }
  return Promise.reject(error);
});

export default API;
