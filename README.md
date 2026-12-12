<h1 align="center">위블 (withBloo) · Web</h1>

<p align="center"><b>어떤 색의 하루도, 나의 기록으로.</b></p>

<p align="center">
  감정 일기, 습관, 거리두기를 한곳에 남기고 돌아보는 기록 서비스
</p>

<p align="center">
  <a href="https://withbloo.site/intro"><b>서비스 소개</b></a> ·
  <a href="https://withbloo.site/login">웹에서 시작하기</a> ·
  <a href="https://github.com/eunochoi/withbloo-native">Android 저장소</a>
</p>

<p align="center">
  <a href="https://withbloo.site/intro">
    <img src=".github/readme/intro.webp" alt="위블 웹 소개 화면. 웹과 Android의 기록 방식 안내와 고양이 블루가 보인다." width="900">
  </a>
</p>

## 프로젝트 소개

**개인 프로젝트**로 제품 기획과 UI 설계, 웹 화면·서버 기능 구현, OCI 운영 배포를 맡았습니다. 사용자는 일기·습관·거리두기 기록을 **기록 피드**에서 함께 보고, 일기 달력에서는 날짜별 감정을 돌아볼 수 있습니다. 웹은 계정에 기록을 저장해 여러 기기에서 이어 쓸 수 있습니다. [기록 피드와 일기 달력](https://github.com/eunochoi/withbloo-web/commit/0a055c71)

| 주요 경험 | 할 수 있는 일 |
| --- | --- |
| 감정 일기 | 감정과 사진을 남기고, 달력에서 날짜별로 확인 |
| 습관과 거리두기 | 이어가고 싶은 습관을 체크하고, 줄이고 싶은 행동의 경과와 다시 시작한 날을 기록 |
| 기록 피드 | 세 종류의 기록을 한곳에서 날짜순으로 탐색 |

## 기술 스택

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-176380?style=flat-square&logo=react&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-171717?style=flat-square&logo=nextdotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-087EA4?style=flat-square&logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-A92C46?style=flat-square&logo=reactquery&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169A1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-087C47?style=flat-square&logo=nginx&logoColor=white)

## 프로젝트 구조

```mermaid
flowchart LR
    UI["브라우저 · React / TanStack Query"] --> Web["Next.js · App Router"]
    Web --> Server["Server Actions / Route Handlers"]
    Server --> DB["Prisma / PostgreSQL"]
    Server --> Media["OCI Object Storage"]
```

초기 Next.js·Express 구성에서 화면과 서버 기능을 App Router 중심으로 옮겼습니다. PostgreSQL은 계정·세션·기록의 관계를 관리하고, 사진 파일은 OCI Object Storage에 둡니다. 화면은 TanStack Query로 조회 결과를 유지하고 기록을 변경한 뒤 관련 데이터를 갱신합니다. [PostgreSQL 이전](https://github.com/eunochoi/withbloo-web/commit/939d04cc)

| 찾아볼 코드 | 역할 |
| --- | --- |
| [앱 라우트](src/app) · [서버 작업](src/common/actions) · [조회 상태](src/common/queries) | 페이지, 기록 조회와 변경, 화면 캐시 |
| [인증](src/common/auth) · [DB 스키마](prisma) | OAuth 연동, JWT 검증, 서버 세션과 기록 모델 |
| [백업](src/common/backup) · [TWA](twa) | 백업·복원 파일 처리, Android 웹 설치용 빌드 구성 |

## 주요 구현

### 1. 목록의 흐름을 유지하는 작성·수정 패널

기록을 탐색하다 편집을 시작하면 현재 화면의 맥락을 유지하고, 기록 URL을 직접 열 때도 같은 작업을 할 수 있어야 했습니다. **병렬·가로채기 라우트**로 목록에서 이동할 때는 패널을 열고, URL로 직접 들어갈 때는 일반 페이지를 표시합니다. 일기와 습관은 두 진입 방식에서 같은 서버 진입점을 사용합니다. [패널 라우트](src/app/%28routes%29/%28app%29/%40panel) · [일기 서버 진입점](src/app/%28routes%29/%28app%29/diary/_entries)

### 2. 로그인 상태를 유지하고 서버에서 세션 종료하기

일반 요청의 인증과 토큰 갱신이 같은 미들웨어에서 처리되던 구조를 나눴습니다. 일반 요청은 짧게 유효한 액세스 JWT로 인증합니다. 갱신이 성공하면 화면은 **원래 작업을 한 번 재시도**하고, 같은 탭에서 갱신 요청이 겹치면 하나로 합칩니다. [클라이언트 갱신](src/common/auth/authAction.ts)

- **쿠키** · 리프레시 쿠키의 `Path`를 갱신 API로 제한했습니다. 갱신이 성공하면 `Set-Cookie`로 `HttpOnly` 쿠키를 교체하고, 응답 JSON에는 성공 여부를 반환합니다. [API 분리](https://github.com/eunochoi/withbloo-web/commit/62c435b4) · [응답 변경](https://github.com/eunochoi/withbloo-web/commit/a8ed799b)
- **서버 세션** · 현재 리프레시 토큰의 해시와 세션 절대 만료 시각을 PostgreSQL에 저장합니다. 해시가 일치할 때만 조건부로 교체하며, 로그아웃하면 서버에서 세션을 폐기합니다. [로테이션](https://github.com/eunochoi/withbloo-web/commit/8d1c7df0) · [로그아웃·계정 삭제](https://github.com/eunochoi/withbloo-web/commit/b099c3c6)
- **첨부 사진** · 기록에 사진을 연결할 때 요청 계정에 사용 권한이 있는지 서버에서 확인하고, 조회 시 만료 시간이 있는 서명 URL을 발급합니다. [이미지 권한 구현](https://github.com/eunochoi/withbloo-web/commit/ce901cc7)

여러 탭에서 동시에 갱신하거나 갱신 응답이 유실된 경우는 세션 동작을 더 검증할 지점입니다.

### 3. 운영 산출물을 보존하는 OCI 배포

운영 프로세스와 새 빌드가 같은 `.next`를 사용하며 오류가 발생했습니다. **Git 커밋별 릴리스 디렉터리**에서 먼저 빌드하고, 새 PM2 프로세스를 내부 포트에서 검증한 뒤 Nginx를 전환하는 절차로 바꿨습니다.

저장소 루트로 앱을 이전한 릴리스에서는 OCI 프로덕션 빌드와 DB 연결을 확인했습니다. 트래픽 전환 뒤에는 공개 페이지·정적 파일·TWA APK 응답과 Google OAuth 리디렉션을 검증했습니다. [웹 앱 루트 이전 커밋](https://github.com/eunochoi/withbloo-web/commit/7612cf61)

<details>
<summary>도메인·백업·데이터 검증 사례</summary>

- **도메인 이전** · `withbloo.site`의 HTTPS와 기존 도메인 리디렉션을 구성했습니다. Google OAuth에 이전 콜백이 남은 원인을 운영 PM2 환경 변수에서 찾아 수정했습니다. APK 서명 인증서와 Digital Asset Links도 검증했습니다. [TWA 구성](https://github.com/eunochoi/withbloo-web/commit/9c05e09e)
- **암호화 백업** · 기록과 사진을 AES-256-GCM 기반 `.bloo`로 내보냅니다. 복원 전 파일 해시, SQLite 외래 키와 DB의 사진 참조가 실제 파일에 대응하는지 확인합니다. [백업 구현](https://github.com/eunochoi/withbloo-web/commit/02b8645c)
- **운영 DB 변경** · PostgreSQL DB 이름을 바꾸기 전에 덤프를 확보하고, 변경 전후 14개 테이블의 행 수와 Prisma 연결을 확인했습니다.

</details>

## 로컬 실행과 검증

웹 저장소 루트에서 실행합니다. 의존성을 설치하고 로컬 PostgreSQL을 연결합니다. 빈 개발 DB를 사용하는 경우 `pnpm prisma:db:push`로 스키마를 적용합니다.

```sh
pnpm install --frozen-lockfile
pnpm prisma:generate
pnpm dev
```

개발 URL은 `http://localhost:3000`입니다. `pnpm lint`로 정적 검사, `pnpm test:habit`으로 습관 기록 규칙, `pnpm build`로 프로덕션 빌드를 확인할 수 있습니다. [실행 스크립트](package.json) · [테스트](tests)

<details>
<summary>로그인·저장·사진 업로드에 필요한 환경 설정</summary>

| 기능 | 로컬 `.env` 설정 |
| --- | --- |
| 기록 저장 | `DATABASE_URL`, `DATA_SECRET_KEY` |
| 소셜 로그인 | `AUTH_SECRET`, 사용하는 제공자의 `AUTH_GOOGLE_*`·`AUTH_KAKAO_*`·`AUTH_NAVER_*` |
| 세션 쿠키 | `NEXT_PUBLIC_DOMAIN`, `ACCESS_SECRET_KEY`, `REFRESH_SECRET_KEY` |
| 사진 저장 | `OCI_REGION`, `OCI_ENDPOINT`, `OCI_BUCKET_NAME`, `OCI_ACCESS_KEY`, `OCI_SECRET_KEY` |

</details>
