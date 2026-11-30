# Morrow

영어와 중국어를 함께 공부하는 유학 준비 학습 앱입니다. 하루 한 문장을 목표로 오늘의 학습, 단계별 커리큘럼, 수준 진단, 학습 진도, 친구와 함께하는 스터디 크루를 제공합니다.

## 구성

- Expo SDK 58 · React Native 0.88 · expo-router 기반 (Android · iOS · Web)
- 탭 화면: 홈 · 학습 · 진단 · 진도 · 크루, 그리고 로그인·설정
- 프로필·레벨·학습 기록은 기기(AsyncStorage)에 저장되어 로그인 없이도 그대로 이어집니다
- 이메일 로그인하면 같은 기록이 Supabase(`user_learning_state`)에도 저장되고, 다른 기기에서 로그인하면 서버 기록과 병합됩니다
- `server/`의 Express 앱은 스타터에서 남은 선택 구성입니다

## 계정 · 서버 동기화 (Supabase)

- `lib/supabase.ts` 하나로 Auth(GoTrue REST)와 학습 상태(PostgREST)를 `fetch`로만 다룹니다(추가 의존성 없음).
- 공개 프로젝트 URL과 Publishable Key가 기본값으로 들어 있어 별도 환경변수 없이도 이메일 로그인이 켜져 있습니다.
  다른 프로젝트로 바꾸려면 `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`를 지정하면 그 값이 우선합니다.
- Publishable Key는 `apikey` 헤더에만 쓰고, `Authorization: Bearer`에는 로그인으로 받은 실제 access token(JWT)만 넣습니다.
- 최초 1회 Supabase 대시보드 → SQL Editor 에서 `supabase/schema.sql`을 실행해 테이블과 RLS(`auth.uid() = user_id`)를 만듭니다.
- 앱은 로그인 직후 서버 기록을 받아 로컬 기록과 병합한 뒤, 이후 변경을 1.2초 모아서 서버에 업서트합니다.

## Android 설치 파일(.apk)

```bash
eas login                      # Expo 계정(Continue with GitHub)
eas build -p android --profile preview
```

- `eas.json`의 `preview`·`production`은 `android.buildType: "apk"`라서 스토어 대신 바로 설치하는 `.apk`가 나옵니다.
- 두 프로필에는 Supabase 공개 값이 `env`로 들어 있어 대시보드에서 따로 입력할 필요가 없습니다.

## 실행

```bash
pnpm install
pnpm dev          # API 서버 + Expo Web 개발 서버
pnpm test         # Vitest
pnpm check        # 타입 검사
```

## 웹 빌드와 배포

```bash
pnpm build:web    # expo export --platform web --output-dir dist/web + 출력물 검사
```

`pnpm build:web`은 `dist/web`에 단일 페이지 앱(SPA)을 만들고, `scripts/verify-web-export.mjs`로 정적 호스팅에서 깨질 자산 경로나 개발용 주소가 남아 있지 않은지 확인합니다.

- `vercel.json`: `pnpm run build:web` → `dist/web`, 모든 경로를 `index.html`로 연결하는 SPA fallback
- `Dockerfile`: 웹 출력과 API 서버를 함께 담는 Node 22 컨테이너

정적 웹 배포(Vercel)만으로 모든 화면이 동작합니다(로그인·동기화 포함).
