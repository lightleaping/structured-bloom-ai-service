# Structured Bloom

### 사용자의 자기보고를 실행 가능한 작은 행동으로 연결하는 웰빙 체크인 서비스

[기존 공개 서비스](https://s23.aiweb2026.site/app/) · React · FastAPI · Pydantic · pytest

## 한눈에 보기

| 항목 | 내용 |
|---|---|
| 프로젝트 | AI 웹융합 수업에서 시작한 개인 프로젝트 |
| 담당 | 문제 정의, UX 흐름, Frontend, Backend, AI API 연결, 배포·검증 |
| 사용자 문제 | 지친 순간에는 긴 조언보다 지금 선택하고 실행할 수 있는 작은 행동이 필요함 |
| 개선 계기 | 공개본 사용 경험과 “실제 심리 요소가 필요하다”는 피드백 |
| 핵심 개선 | AI의 감정 단정 → 사용자 자기보고·확인·수정 중심의 폐루프 |
| 운영 증거 | 2026년 6월 공개 배포 계보, 2026-11-29 서비스·API 재확인 |
| 검증 | Backend 9/9, Frontend 2/2, production build 통과 |

## 문제를 어떻게 바꿨는가

초기 공개본에서 자유 텍스트를 구조화하고 활동을 추천하는 End-to-End 흐름을 구현했습니다. 실제 사용 경험과 피드백을 바탕으로, 이번 MVP에서는 사용자가 상태를 직접 선택하고 결과를 확인·수정하며 실행까지 이어 가도록 제품 흐름을 확장했습니다.

```text
현재 상태 자기보고
→ 확인·수정 가능한 요약
→ 시간과 부담이 다른 행동 3개
→ 한 개 선택·실행
→ 실행 직후 부담·도움 기록
```

| Before | After |
|---|---|
| AI가 감정·상황을 추론 | 사용자가 감정·에너지·부담을 직접 선택 |
| 결과를 받아보는 흐름 | 요약을 확인·수정·보류 |
| 활동 1개 추천 | 시간·부담이 다른 행동 3개 중 직접 선택 |
| 추천에서 종료 | 선택·실행·전후 기록까지 연결 |
| 일반 추천 흐름 | 위기 입력을 분리한 안전 경로 |

## 제품 판단

### 사용자의 입력이 원본이다

AI 요약은 확정된 판단이 아니라 “이렇게 이해했어요”라는 가설입니다. 사용자는 `맞아요`, `수정할래요`, `잘 모르겠어요` 중 하나를 선택합니다.

### 화면 방문이 아니라 행동 완료를 본다

다음 파일럿의 핵심 퍼널은 `체크인 완료 → 행동 선택 → 실행 기록 완료`입니다. 이후 반복 사용과 사용자 피드백을 함께 보고 유지·개선·중단을 판단합니다.

### 안전 경계를 기능으로 만든다

위기 표현 또는 `지금 안전하지 않아요` 선택 시 일반 요약과 활동을 반환하지 않습니다. 진단·치료·효과 보장 표현은 응답 모델에서 차단합니다.

## 기술 선택

| 선택 | 이유 |
|---|---|
| React + Vite | 단계형 체크인 UI를 빠르게 실험하고 모바일 웹으로 확장 |
| FastAPI + Pydantic | 입력·응답 계약과 경계값을 명시하고 자동 검증 |
| 검토된 규칙 기반 추천 | 핵심 흐름과 안전 규칙을 일관되게 검증 |
| 단일 저장소·릴리스 | Frontend와 Backend의 동일 버전 추적 |
| pytest + Node test runner | 정상·경계·위기·잘못된 상태 전이를 반복 검증 |

## 코드 구조

```text
backend/
├── app/
│   ├── config.py       # 릴리스, 기준 SHA, 환경별 CORS
│   ├── models.py       # API 계약, 입력 경계, 금지 표현
│   └── service.py      # 요약, 안전 분기, 추천, 실행 기록
├── tests/test_mvp.py   # API·제품 규칙 9개 테스트
└── main.py             # FastAPI 라우팅

frontend/
├── src/App.jsx         # 자기보고 5단계 UI
├── src/workflow.js     # 정상·위기 상태 전이
└── tests/              # 흐름 회귀 테스트
```

라우팅, API 계약, 제품 규칙, 배포 설정을 분리해 각 파일의 책임을 한 가지로 제한했습니다.

## API 흐름

```text
POST /v2/check-ins/summary
  → 사용자 확인·수정
POST /v2/recommendations
  → 행동 선택·실행
POST /v2/outcomes
  → 전후 기록
```

| API | 역할 |
|---|---|
| `GET /version` | 동일 릴리스·commit·schema·과거 기준 SHA 확인 |
| `POST /analyze` | 기존 공개 Frontend의 요청·응답 계약 유지 |
| `POST /v2/check-ins/summary` | 자기보고 보존, 가설형 요약 또는 안전 경로 |
| `POST /v2/recommendations` | 확인된 입력으로 행동 정확히 3개 반환 |
| `POST /v2/outcomes` | 실행 상태와 전후 부담·도움 기록 |

## 검증 결과

| 검증 | 결과 |
|---|---|
| Backend API·제품 규칙 | 9/9 passed |
| 기존 `/analyze` 응답 계약 | passed |
| Frontend 상태 전이 | 2/2 passed |
| Vite production build | passed |
| 위기 입력 일반 추천 차단 | passed |
| 행동 3개·가용 시간 준수 | passed |
| 사용자 수정 요약 반영 | passed |
| 완료 기록 필수값 검증 | passed |

## 실행

Backend:

```powershell
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Frontend:

```powershell
cd frontend
npm ci
npm test
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm run dev
```

- UI: `http://localhost:5173`
- API docs: `http://127.0.0.1:8000/docs`
- Version: `http://127.0.0.1:8000/version`

## 운영 설계

기존 `/app/`과 `/analyze` 계약을 유지하면서 같은 서비스에 `/mvp/`와 `/v2/*`를 추가합니다. 개선본부터 Frontend와 Backend를 동일 commit과 tag로 배포하고, 환경별 CORS, rate limit, 로그 마스킹, 브라우저 E2E와 접근성을 릴리스 체크리스트로 관리합니다.

루트 `Dockerfile`은 동일 Backend 코드를 Hugging Face Docker Space에서 실행합니다. 배포 환경의 `ALLOWED_ORIGINS`, `RELEASE_TAG`, `RELEASE_COMMIT_SHA`, `BUILD_TIME_UTC`를 주입하면 `/version`에서 Frontend와 같은 릴리스를 확인할 수 있습니다.

첫 모바일 경로는 PWA입니다. 동일 React 코드로 설치·업데이트·모바일 완료율을 먼저 검증하고, 스토어 배포 필요성이 확인되면 Android 패키징을 별도 릴리스로 진행합니다.

## Contact

[GitHub · lightleaping](https://github.com/lightleaping) · [workingskyroad@gmail.com](mailto:workingskyroad@gmail.com)
