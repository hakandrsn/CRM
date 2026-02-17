# Orval Entegrasyon Rehberi

Bu belge, NestJS backend API'si ile frontend projesi arasında **Orval** kullanarak, **OpenAPI (Swagger)** tabanlı ve **tip güvenli** bir iletişim katmanı kurmanızı sağlar.

## 🧱 1. Backend Tarafı (Burada Ne Yapmalısınız?)

Backend projesinde yapmanız gereken tek şey, Swagger modülünün doğru çalıştığından ve JSON çıktısının erişilebilir olduğundan emin olmaktır. Mevcut `main.ts` konfigürasyonunuz buna zaten uygundur.

1.  **Backend'i çalıştırın:**
    ```bash
    npm run start:dev
    ```

2.  **Swagger JSON adresini doğrulayın:**
    - Tarayıcınızda veya Postman'de şu adresi açın: `http://localhost:3000/api/docs-json`
    - Karşınıza büyük bir JSON verisi gelmelidir. Bu veri, API'nizin tüm şemasını (endpoint'ler, DTO'lar) içerir.

> **Not:** Eğer CORS hatası alırsanız, `.env` dosyasındaki `CORS_ORIGINS` değişkenine frontend adresinizi (örn. `http://localhost:5173`) ekleyip backend'i yeniden başlatın.

---

## 🎨 2. Frontend Tarafı (Orada Ne Yapmalısınız?)

Frontend projenizde (React, Vue, vb.) Orval kurulumu ve konfigürasyonu yapmalısınız.

### 2.1. Paketlerin Kurulumu

```bash
npm install --save-dev orval
npm install axios @tanstack/react-query
```

### 2.2. Özel Axios Instance Oluşturma (Auth İçin)

Token yönetimi (Login olduğunda token ekleme, 401 hatasında logout vb.) için "custom instance" kullanacağız.
Frontend projenizde `src/api/axios-instance.ts` (veya benzer bir yol) oluşturun:

```typescript
// src/api/axios-instance.ts
import axios, { AxiosRequestConfig } from 'axios';

export const AXIOS_INSTANCE = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api', // Backend URL
  headers: { 'Content-Type': 'application/json' },
});

export const customInstance = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const source = axios.CancelToken.source();
  const promise = AXIOS_INSTANCE({
    ...config,
    ...options,
    cancelToken: source.token,
  }).then(({ data }) => data);

  // @ts-ignore
  promise.cancel = () => {
    source.cancel('Query was cancelled');
  };

  return promise;
};

// Request Interceptor: Token Ekleme
AXIOS_INSTANCE.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token'); // Veya cookie'den okuyun
  if (token) {
    config.headers.Authorization = `Bearer ${token}`; // NestJS "Bearer" bekliyor
  }
  return config;
});
```

### 2.3. Orval Konfigürasyonu

Proje kök dizininde `orval.config.ts` dosyası oluşturun:

```typescript
import { defineConfig } from 'orval';

export default defineConfig({
  crm: {
    output: {
      mode: 'tags-split', // Kodları Controller (Tag) bazında ayrı dosyalara böler (Örn: auth.ts, users.ts)
      target: 'src/api/endpoints', // Hook'ların çıkacağı klasör
      schemas: 'src/api/model', // Interface'lerin (DTO) çıkacağı klasör
      client: 'react-query', // React Query hook'ları üretir
      mock: false,
      override: {
        mutator: {
          path: './src/api/axios-instance.ts', // Yukarıda oluşturduğumuz dosya
          name: 'customInstance',
        },
      },
    },
    input: {
      target: 'http://localhost:3000/api/docs-json', // Backend Swagger JSON adresi
    },
  },
});
```

### 2.4. Kod Üretimi (Generate)

Frontend `package.json` dosyanıza script ekleyin:

```json
"scripts": {
  "api:gen": "orval"
}
```

Ve çalıştırın:

```bash
npm run api:gen
```

✅ **Sonuç:** `src/api` klasörü altında backend'deki tüm Controller'larınız için hazır React Query hook'ları (örn: `useAuthLogin`, `useUsersFindAll`) oluşacaktır.

---

## 🚀 3. Kullanım Örneği

Artık component içinde API çağrısı yapmak çok basittir:

```tsx
import { useAuthLogin } from '@/api/endpoints/auth/auth';
// Interface'ler de otomatik gelir
import { LoginDto } from '@/api/model';

export const LoginPage = () => {
  // Generated hook kullanımı
  const { mutate: login, isPending, error } = useAuthLogin();

  const handleLogin = (values: LoginDto) => {
    login({ data: values }, {
      onSuccess: (response) => {
        // Backend'den dönen response (LoginResponseDto)
        console.log('Access Token:', response.accessToken);
        localStorage.setItem('access_token', response.accessToken);
      },
      onError: (err) => {
        console.error('Giriş başarısız:', err);
      }
    });
  };

  return (
    <button onClick={() => handleLogin({ email: 'user@example.com', password: '123' })} disabled={isPending}>
      {isPending ? 'Giriliyor...' : 'Giriş Yap'}
    </button>
  );
};
```
