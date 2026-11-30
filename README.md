# Morrow

영어와 중국어를 함께 공부하는 유학 준비 학습 앱입니다. 하루 한 문장을 목표로 오늘의 학습, 단계별 커리큘럼, 수준 진단, 학습 진도, 친구와 함께하는 스터디 크루를 제공합니다.

## 구성

- Expo SDK 58 · React Native 0.88 · expo-router 기반 (Android · iOS · Web)
- 탭 화면: 홈 · 학습 · 진단 · 진도 · 크루, 그리고 로그인·설정
- 프로필·레벨·학습 기록은 기기(AsyncStorage)에 저장되어 로그인 없이도 그대로 이어집니다
- 계정 서버 없이 동작하며, `server/`의 Express 앱은 스타터에서 남은 선택 구성입니다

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

정적 웹 배포(Vercel)만으로 모든 화면이 동작합니다.
