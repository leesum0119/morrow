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

## 앱이 켜지자마자 꺼지던 문제 (2026-12-01)

릴리즈 `.apk`가 화면이 뜨기 전에 종료되던 원인을 아래처럼 막았습니다.

- **Expo SDK 58은 릴리즈 빌드에서 R8(코드 축소)을 기본으로 켭니다.** R8은 리플렉션으로만 만들어지는 클래스 생성자를 "쓰는 곳이 없다"고 보고 지우는데, 그 클래스가 앱 시작 시점에 만들어지면 React Native가 뜨기 전에 프로세스가 죽습니다.
  → `expo-build-properties`에서 `android.enableMinifyInReleaseBuilds: false`로 끄고, 나중에 다시 켜더라도 Room/WorkManager·알림 클래스는 남도록 `extraProguardRules` keep 규칙을 넣었습니다.
- **`android.minSdkVersion`을 24 → 26으로 올렸습니다.** Expo 모듈 v2는 `java.nio.file.Path`가 없는 안드로이드 7(API 24/25)에서 시작과 동시에 죽습니다.
- **`experiments.reactCompiler`를 껐습니다.** 릴리즈 빌드에서 컴포넌트를 다시 쓰는 실험 기능이라 원인 후보를 줄였습니다.
- **사용하지 않는 `POST_NOTIFICATIONS` 권한과 `expo-video` 플러그인 설정을 뺐습니다.**
- **JS 쪽 방어**: `app/_layout.tsx`를 `AppErrorBoundary`로 감싸 렌더 오류가 나도 앱이 조용히 꺼지지 않고 원인을 화면에 보여 줍니다. 전역 오류 핸들러(`lib/crash-log.ts`)는 오류를 기기에 남기고, 설정 → **앱 진단**에서 확인할 수 있습니다. 시작 시점에 쓰지 않던 tRPC·react-query 프로바이더도 걷어냈습니다.

## 화면 테마

설정 → **화면 테마**(기기 설정 / 라이트 / 다크)와 **색상 테마**(상쾌한 민트 · 맑은 블루 · 보라)를 따로 고를 수 있습니다. 선택은 기기에 저장되고, 모든 화면이 `useLingoPalette()` 색으로 그려집니다(색은 `lib/_core/theme.ts`).

오늘 날짜는 `hooks/use-today.ts`가 1분마다 그리고 앱이 다시 앞으로 나올 때 확인하므로, 앱을 켜 둔 채 자정이 지나도 오늘의 레슨·연속 학습·요일 표시가 그날 날짜로 바뀝니다.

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
