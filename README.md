# Structured Bloom

### 사용자의 자기보고를 작은 행동으로 연결하는 웰빙 체크인 서비스

> 사용자가 직접 선택한 현재 상태를 확인 가능한 요약으로 정리하고, 지금 실행할 수 있는 작은 행동 하나와 실행 직후 기록까지 연결합니다.

**Status:** Local MVP · Backend 8/8 · Frontend 2/2 · Production build passed

## 프로젝트·운영 정보

| 항목 | 내용 |
|---|---|
| 형태 | AI 웹융합 수업에서 시작한 개인 구현 프로젝트 |
| 담당 | 문제 정의, 사용자 흐름, React Frontend, FastAPI Backend, AI API 연결, 배포·검증 |
| 최초 공개 배포 | 2026년 6월 Git 계보에서 확인 |
| 현재 공개 상태 | 2026-11-29 기준 Frontend·Backend HTTP 200 및 핵심 추천 요청 재확인 |
| 서비스 | [기존 공개 버전](https://s23.aiweb2026.site/app/) |
| 개선 MVP | 이 저장소의 통합 Frontend·Backend, 로컬 검증 완료 |
| 실제 사용자 | 수업에서 동급생이 공개본을 사용했다는 회고 기록이 있으나 정확한 인원·완료율 로그는 없음 |
| 개선 계기 | 사용 경험과 교수 피드백을 바탕으로 자기보고·확인·실행·회고 흐름으로 재설계 |

정확한 사용자 수와 트래픽을 추정해 적지 않았습니다. 대신 공개 URL, 배포 계보, bundle hash, API 응답, 테스트 결과처럼 다시 확인할 수 있는 증거를 구분해 기록했습니다.

## 이 프로젝트에서 보여주는 것

- 사용자 피드백을 기능 추가가 아닌 **문제 재정의**로 연결한 과정
- AI의 상태 단정 대신 사용자의 선택·확인·수정권을 보존한 설계
- Frontend와 Backend를 하나의 릴리스로 통합한 버전 관리
- 안전 경계를 제품 요구사항과 자동화 테스트로 만든 경험
- 구현 완료, 검증 완료, 공개 전 남은 위험을 구분한 문서화

## 사용자 문제

피곤하거나 생각이 복잡할 때는 긴 조언보다 지금 할 수 있는 작은 선택이 필요합니다. 초기 버전은 자유 텍스트에서 AI가 감정과 상황을 추론해 활동 하나를 추천했습니다. 그러나 이 방식에는 세 가지 문제가 있었습니다.

| 문제 | 사용자에게 생길 수 있는 경험 |
|---|---|
| AI가 감정을 확정함 | 사용자의 실제 상태와 다른 결과를 받아도 수정하기 어려움 |
| 추천이 한 번에 끝남 | 제안이 실제 행동과 기록으로 이어졌는지 알 수 없음 |
| 안전 경계가 약함 | 위기 표현에도 일반 활동을 계속 추천할 위험 |

수업 피드백의 “심리 요소”를 질환 추정이나 점수화로 해석하지 않고, 사용자가 자신의 상태를 직접 표현하고 결과를 확인할 수 있는 폐루프로 재설계했습니다.

## 개선한 사용자 흐름

```text
현재 상태 자기보고
→ 입력을 바탕으로 한 가설형 요약
→ 사용자의 확인·수정
→ 시간과 부담이 다른 행동 3개
→ 한 개 선택·실행
→ 실행 직후 부담·도움·다음 필요 기록
```

### Before → After

| 구분 | 초기 공개 버전 | 현재 MVP |
|---|---|---|
| 상태 입력 | 자유 텍스트 + 시간 | 감정, 에너지, 부담, 원하는 변화, 시간 |
| AI 역할 | 감정·상황 추론 | 자기보고를 정리한 가설 제시 |
| 사용자 통제 | 결과 확인 | 확인·수정·보류 |
| 추천 | 활동 1개 | 예상 시간·부담이 다른 행동 3개 |
| 실행 연결 | 첫 행동 표시 | 선택·단계 실행·완료 기록 |
| 피드백 | 없음 | 전후 부담·도움·다음 필요 |
| 안전 | 기본 오류 처리 | 위기 입력 시 일반 추천 중단 |

## 사용자 반응을 다음 제품 가설로 바꾼 과정

```text
공개 웹 서비스 사용
→ “실제 심리 요소가 필요하다”는 피드백
→ AI가 더 많이 추론하는 방향을 보류
→ 사용자가 직접 상태를 선택하고 수정하는 MVP 설계
→ 행동 선택·완료·전후 기록을 핵심 행동으로 정의
→ 로컬 테스트와 제한 파일럿 준비
```

다음 검증에서는 단순 화면 방문보다 `체크인 완료 → 행동 선택 → 실행 기록 완료`를 핵심 퍼널로 봅니다. 반복 이용을 판단하려면 익명 이벤트 정책과 실제 사용자 파일럿이 먼저 필요하므로, 현재 README에는 재방문이나 효과 수치를 주장하지 않습니다.

## 핵심 제품 판단

### 1. 사용자의 입력이 원본이다

AI 요약은 “이렇게 이해했어요”라는 가설로만 제시합니다. 사용자는 `맞아요`, `수정할래요`, `잘 모르겠어요` 중 하나를 선택할 수 있습니다.

### 2. 추천보다 선택 가능성이 중요하다

행동을 정확히 3개로 제한하고 예상 시간과 부담을 함께 보여줍니다. 사용자가 하나를 직접 고르고, 실행하지 않거나 중단할 수 있습니다.

### 3. 효과를 과장하지 않는다

실행 전후 기록은 그 순간의 제품 유용성을 확인하기 위한 것입니다. 치료 효과, 증상 완화, 정신건강 개선을 주장하지 않습니다.

### 4. 위험한 상황에서는 추천을 멈춘다

위기 표현 또는 `지금 안전하지 않아요` 선택 시 일반 요약과 행동을 반환하지 않고 안전 안내로 전환합니다.

## 구현 범위

| Layer | 구현 |
|---|---|
| Frontend | React, Vite, 자기보고 5단계 UI, 정상·안전 상태 전이 |
| Backend | FastAPI, Pydantic v2 schema, 요약·추천·outcome API |
| Validation | 입력 경계, 금지 표현, 행동 수·시간·부담 검증 |
| Safety | 위기 fixture, 직접 안전 선택, 일반 추천 차단 |
| Versioning | 동일 release commit, schema, 과거 기준 SHA를 `/version`에 노출 |
| Tests | pytest 8개, Frontend workflow 2개 |

현재 행동 생성은 안전 경계와 UX를 먼저 검증하기 위한 결정론적 fallback입니다. 실제 LLM 연결은 구조화 출력과 장애 fallback이 준비된 뒤 진행합니다.

## 기술을 선택한 이유

| 선택 | 이유 |
|---|---|
| React + Vite | 상태 전이가 많은 체크인 흐름을 작은 UI 단계로 빠르게 실험하고 모바일 웹으로 확장하기 위해 선택 |
| FastAPI + Pydantic | 입력·응답 계약과 경계값을 API schema와 validation으로 명시하기 위해 선택 |
| 결정론적 fallback | LLM 품질보다 사용자 흐름과 안전 규칙을 먼저 반복 검증하기 위해 사용 |
| 하나의 저장소·릴리스 | 과거 Frontend와 HF Backend의 버전 드리프트를 다시 만들지 않기 위해 통합 |
| pytest + Node test runner | 정상 흐름뿐 아니라 위기·경계·잘못된 상태 전이를 자동으로 재검증하기 위해 선택 |

## 시스템 구조

```text
React Frontend
  → POST /v2/check-ins/summary
  → 사용자 확인·수정
  → POST /v2/recommendations
  → 행동 선택·실행
  → POST /v2/outcomes
  → 전후 기록

FastAPI Backend
  → Pydantic validation
  → Safety boundary
  → Deterministic recommendation fallback
  → Version metadata
```

## API

| Method | Path | 역할 |
|---|---|---|
| GET | `/version` | 릴리스·스키마·기준선 계보 |
| POST | `/v2/check-ins/summary` | 자기보고 보존, 가설형 요약 또는 안전 경로 |
| POST | `/v2/recommendations` | 확인된 요약을 바탕으로 행동 3개 반환 |
| POST | `/v2/outcomes` | 실행 상태와 전후 부담·도움 기록 |

## 검증 결과

| 검증 | 결과 |
|---|---|
| Backend pytest | 8/8 passed |
| Frontend workflow | 2/2 passed |
| Vite production build | passed |
| 위기 입력 일반 추천 차단 | passed |
| 행동 정확히 3개·가용 시간 이내 | passed |
| 사용자 수정 요약 반영 | passed |
| 완료 기록 필수값·효과 표현 제한 | passed |

테스트는 정상 흐름뿐 아니라 경계값, 스키마 차이, 위기 흐름, 잘못된 상태 전이를 포함합니다.

## 과거 배포에서 단일 기준 소스로

초기 공개 서비스는 GitHub Frontend와 별도 Hugging Face Backend가 서로 다른 계보로 운영됐습니다.

| 계층 | 보존 기준 |
|---|---|
| 공개 Frontend | `aff0d70fecfe2969421d8895c30985ef497fae98` |
| 공개 HF Backend | `f86f4fcb389ade069d6098bde0657c7b1cd2175b` |

현재 공개 서비스는 그대로 보존했습니다. 개선본부터는 이 저장소의 `frontend/`와 `backend/`를 하나의 release commit과 tag로 함께 관리합니다. 실제 호스팅이 분리되어도 두 배포본의 버전은 같아야 합니다.

## 실행 방법

### Backend

```powershell
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API docs: `http://127.0.0.1:8000/docs`
- Version: `http://127.0.0.1:8000/version`

### Frontend

```powershell
cd frontend
npm ci
npm test
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm run dev
```

- Local UI: `http://localhost:5173`

Production build:

```powershell
npm run build
```

## 프로젝트 구조

```text
structured-bloom-ai-service/
├── BASELINE.md
├── backend/
│   ├── fixtures/
│   ├── tests/test_mvp.py
│   ├── main.py
│   └── requirements*.txt
├── frontend/
│   ├── src/App.jsx
│   ├── src/workflow.js
│   ├── tests/workflow.test.mjs
│   └── package.json
└── README.md
```

## 공개 전 남은 과제

- 실제 LLM 구조화 출력과 timeout·429·malformed JSON fallback
- 운영 CORS allowlist, rate limit, 로그 마스킹
- 개인정보 안내와 데이터 보존·삭제 정책
- 위기 오탐 후 안전 확인·일반 흐름 복귀
- 공식 도움 정보의 배포 직전 재검증
- 브라우저 E2E, 320px, 키보드, 스크린리더
- Frontend·Backend 동일 릴리스의 스테이징 검증과 롤백 훈련

## 모바일 확장

첫 모바일 경로는 반응형 웹 기반 PWA입니다. 기존 React 코드를 재사용하면서 홈 화면 설치, standalone UI, 안전한 업데이트 경험을 낮은 비용으로 검증할 수 있습니다. API 응답과 자유 텍스트는 service worker에 캐시하지 않습니다.

PWA의 모바일 완료율·설치율·재방문·오류율을 확인한 뒤 스토어 배포 필요성이 확인되면 Android 패키징을 별도 저장소에서 진행합니다.

## 기술 스택

`React` · `JavaScript` · `Vite` · `FastAPI` · `Pydantic` · `pytest` · `Node Test Runner`

## Contact

[GitHub · lightleaping](https://github.com/lightleaping) · [workingskyroad@gmail.com](mailto:workingskyroad@gmail.com)
