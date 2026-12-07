# 위블 (withBloo) 웹

**어떤 하루든, 모두 나의 기록으로.** 위블은 감정 일기, 습관, 줄이고 싶은 행동에서 잠시 거리를 두는 기록을 모아 돌아보는 서비스입니다.

[서비스 소개](https://withbloo.site/intro) · [Android 앱 저장소](https://github.com/eunochoi/withbloo-native)

개인 프로젝트로 기획, 웹 화면과 서버 기능 개발, 배포를 맡았습니다. 웹에서는 로그인 후 기록을 저장하고, 피드에서 일기·습관·거리두기 기록을 날짜순으로 확인하거나 일기 달력에서 원하는 날짜를 찾을 수 있습니다. [기록 피드와 일기 달력 구현](https://github.com/eunochoi/withbloo-web/commit/0a055c71)

## 프로젝트 구조

브라우저의 React 화면이 Next.js의 Server Actions와 Route Handlers를 호출합니다. 서버는 Prisma를 통해 PostgreSQL의 계정·세션·기록을 읽고 쓰며, 첨부 사진은 OCI Object Storage에 저장합니다.

| 코드 위치 | 역할과 기술 |
| --- | --- |
| [`next/src/app`](next/src/app) | TypeScript·React·Next.js App Router 기반 화면, API와 인증 라우트 |
| [`next/src/common/actions`](next/src/common/actions) · [`queries`](next/src/common/queries) | 서버의 기록 조회·변경과 TanStack Query의 화면 데이터 관리 |
| [`next/src/common/auth`](next/src/common/auth) | Auth.js 로그인 연동, JWT 검증, 갱신 및 서버 세션 관리 |
| [`next/prisma`](next/prisma) · [`next/src/common/backup`](next/src/common/backup) | PostgreSQL 스키마와 암호화 백업 파일 처리 |
| [`twa`](twa) | Android에서 웹을 설치할 수 있도록 하는 TWA 빌드 구성 |

작성·수정 화면은 경로와 브라우저 기록이 필요한 경우 App Router의 병렬·가로채기 라우트를 사용합니다. 일기와 습관은 일반 경로로 직접 들어갈 때와 목록에서 패널로 열 때 같은 서버 진입점을 사용합니다. 화면 안의 간단한 선택기는 로컬 상태로 제어합니다.

## 웹 인증과 세션 관리

초기에는 일반 요청의 인증 미들웨어가 액세스·리프레시 쿠키를 함께 처리했습니다. 화면 요청의 인증과 세션 갱신을 분리하고, 로그인 유지와 세션 폐기를 각 단계에서 어떻게 처리할지 정리했습니다.

```text
화면에서 서버 작업 호출 → 인증 갱신 필요 응답 → 갱신 API 호출
  → 서버에서 리프레시 JWT와 DB 세션 확인 → 토큰 쿠키 교체
  → 화면에서 원래 서버 작업을 한 번 재시도
```

| 단계 | 변경과 이유 |
| --- | --- |
| 갱신 API 분리 | 일반 요청은 짧게 유효한 액세스 JWT로 인증하고, 리프레시 쿠키의 `Path`를 갱신 API로 제한했습니다. 인증 갱신이 필요한 작업은 브라우저가 갱신 성공 후 한 번 다시 요청합니다. [API 분리](https://github.com/eunochoi/withbloo-web/commit/62c435b4) · [자동 갱신](https://github.com/eunochoi/withbloo-web/commit/37f66f78) |
| 토큰 전달 경로 정리 | 갱신 응답의 JSON에서 액세스 토큰 원문을 제거했습니다. 브라우저는 `Set-Cookie`로 `HttpOnly` 쿠키를 교체하고, 클라이언트 코드는 갱신 성공 여부를 기준으로 동작합니다. [응답 변경](https://github.com/eunochoi/withbloo-web/commit/a8ed799b) |
| 서버에서 세션 수명 관리 | PostgreSQL에 현재 리프레시 토큰의 해시와 세션의 절대 만료 시각을 보관합니다. 요청 토큰과 저장된 해시가 일치할 때만 조건부 업데이트로 교체합니다. 교체 조건을 충족하지 못하면 세션을 폐기합니다. 로그아웃은 서버 세션을 폐기하고, 계정 삭제는 연결된 세션을 정리합니다. [로테이션](https://github.com/eunochoi/withbloo-web/commit/8d1c7df0) · [로그아웃·계정 삭제](https://github.com/eunochoi/withbloo-web/commit/b099c3c6) |

같은 탭에서 여러 작업이 동시에 갱신을 요청하면 한 요청으로 합칩니다. 여러 탭의 동시 갱신, 연속 발급 시 토큰 고유성, 갱신 응답 유실 뒤 재시도는 추가로 검증할 경계입니다. [클라이언트 재시도](next/src/common/auth/authAction.ts) · [서버 토큰·세션 처리](next/src/common/auth/token.ts)

## 첨부 사진 접근과 백업

- 업로드 파일은 서버에서 이미지 형식과 크기를 확인하고 변환합니다. 변환한 이미지의 해시로 저장 객체를 재사용하고, 기록에 연결할 때 요청 계정이 참조할 수 있는 이미지인지 서버에서 확인합니다. 조회에는 유효기간이 있는 서명 URL을 발급합니다. [이미지 저장·권한 변경](https://github.com/eunochoi/withbloo-web/commit/ce901cc7)
- 기록과 첨부 사진을 비밀번호 기반 AES-256-GCM `.bloo` 파일로 내보냅니다. 복원 전 파일 목록·해시와 SQLite 외래 키를 검사하고, DB의 사진 참조와 백업 파일이 일치하는지 확인합니다. [웹 백업 구현](https://github.com/eunochoi/withbloo-web/commit/02b8645c)

## Next.js 마이그레이션과 운영 배포

- **웹 구조 이전.** 초기 Next.js·Express 구성을 Next.js App Router 중심으로 정리했습니다. 조회와 변경을 서버에서 처리하도록 옮기고 Prisma·PostgreSQL로 데이터 계층을 이전했습니다. [PostgreSQL 스키마](https://github.com/eunochoi/withbloo-web/commit/939d04cc) · [인증 Server Actions](https://github.com/eunochoi/withbloo-web/commit/4fae03ec)
- **OCI 배포 개선.** 운영 중인 Next.js와 새 빌드가 같은 `.next`를 사용하며 발생한 오류를 계기로 배포 절차를 바꿨습니다. Git 커밋 기준으로 별도 릴리스 디렉터리에서 빌드하고, 새 PM2 프로세스를 내부 포트에서 검증한 뒤 Nginx 트래픽을 전환했습니다. 새 빌드가 운영 산출물을 덮어쓰는 경로를 제거했습니다.
- **도메인과 로그인 운영.** `withbloo.site`로 이전할 때 HTTPS와 기존 도메인 리디렉션을 구성했습니다. Google OAuth 콜백에 이전 도메인이 남은 원인을 운영 PM2 환경 변수에서 찾아 수정하고, 생성된 콜백 URL을 확인했습니다. Android 웹 설치용 TWA는 APK 서명 인증서 지문과 Digital Asset Links를 연결해 검증했습니다. [TWA 빌드 구성](https://github.com/eunochoi/withbloo-web/commit/9c05e09e) · [소개 페이지 다운로드](https://github.com/eunochoi/withbloo-web/commit/cd40cd93)
- **운영 DB 변경 검증.** PostgreSQL 데이터베이스 이름을 변경하기 전 덤프를 확보하고, 변경 전후 14개 테이블의 행 수와 Prisma 연결을 확인했습니다.

OCI 배포는 `Git 커밋 → 별도 릴리스 디렉터리 빌드 → PM2 내부 포트 확인 → Nginx 트래픽 전환` 순서로 진행했습니다. 배포·복구 시간 계측과 CI/CD는 후속 과제입니다.

## 로컬 개발

`next/`에서 pnpm으로 의존성을 설치합니다. 로그인과 기록 기능을 실행하려면 로컬 환경에 PostgreSQL 연결, OAuth, 세션 서명 및 OCI Object Storage 설정이 필요합니다.

```sh
cd next
pnpm install --frozen-lockfile
pnpm prisma:generate
pnpm dev
```

- 개발 스크립트는 포트 `3000`을 사용합니다.
- `pnpm lint`로 정적 검사, `pnpm test:habit`로 습관 기록 테스트를 실행할 수 있습니다. [나머지 스크립트](next/package.json) · [테스트](next/tests)
