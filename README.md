# Structured Bloom — Wellbeing MVP

> 사용자가 직접 보고한 현재 상태를 AI의 단정이 아닌 **확인 가능한 가설**로 정리하고, 지금 할 수 있는 작은 행동 하나와 실행 직후 기록까지 연결하는 일상 웰빙 도구입니다.

![Status](https://img.shields.io/badge/status-local%20MVP-f28b6d)
![Backend](https://img.shields.io/badge/backend-8%2F8%20tests-7d9a78)
![Frontend](https://img.shields.io/badge/frontend-2%2F2%20tests-7d9a78)
![Schema](https://img.shields.io/badge/schema-2.0-495a48)

## 30초 요약

| 질문 | 답 |
|---|---|
| 어떤 문제를 풀었나? | 사용자의 감정을 AI가 단정하던 기존 흐름을 자기보고·확인·수정 가능한 폐루프로 개선했습니다. |
| 무엇을 구현했나? | 자기보고 → 가설형 요약 → 행동 3개 → 1개 선택·실행 → 전후 부담·도움 기록 |
| 안전 경계는? | 진단·치료·효과 보장 표현을 차단하고, 위기 입력에서는 일반 추천을 중단합니다. |
| 기술은? | React/Vite, FastAPI, Pydantic, pytest, Node test runner |
| 검증 상태는? | Backend 8/8, Frontend 2/2, Vite production build 통과 |
| 공개됐나? | 이 개선본은 로컬 MVP입니다. 기존 공개 버전과 HF Space는 변경하지 않았습니다. |

## 개선 배경

초기 버전은 자유 텍스트를 받아 AI가 감정·에너지·상황을 추론하고 활동 하나를 추천했습니다. 수업 피드백에서 “실제 심리 요소가 들어가면 좋겠다”는 방향을 얻은 뒤, 심리 상태를 더 많이 추론하는 대신 사용자의 자기보고와 수정권을 강화하는 쪽으로 재설계했습니다.

ChatGPT 개발 대화에는 초기 아이디어 선정, FastAPI·React 연결, Hugging Face `/analyze` 호출, 한글 출력과 Frontend 오류 해결, 빌드·배포 절차가 남아 있습니다. 이 기록은 문제 해결 과정의 보조 자료로 사용하며, 실제 배포 여부와 코드 계보는 공개 URL·Git commit·bundle hash·API 응답을 별도로 대조했습니다.

## Before → After

| 구분 | 초기 공개 버전 | Wellbeing MVP |
|---|---|---|
| 입력 | 자유 텍스트 + 시간 | 감정, 에너지, 부담, 원하는 변화, 시간, 선택 설명 |
| 상태 해석 | AI가 감정·상황 추론 | 사용자 자기보고를 보존한 가설형 요약 |
| 사용자 통제 | 결과 확인 중심 | 맞아요 / 수정할래요 / 잘 모르겠어요 |
| 추천 | 활동 1개 | 시간·부담이 다른 행동 정확히 3개 |
| 실행 | 첫 행동 표시 | 1개 선택, 단계 실행, 완료 기록 |
| 측정 | 없음 | 실행 전후 부담·도움·다음 필요 기록 |
| 안전 | 일반 오류 처리 | 위기 시 일반 추천 중단, 비임상 경계 |

## 사용자 흐름

```text
사용자 자기보고
  → 입력에서 이해한 가설형 요약
  → 사용자의 확인·수정
  → 작은 행동 정확히 3개
  → 한 개 선택·실행
  → 전후 부담과 도움 기록
```

위기 표현 또는 `지금 안전하지 않아요`가 선택되면 이 흐름을 중단하고 112·119·109 안내를 표시합니다. 공개 배포 전에는 공식 출처와 문구를 다시 확인해야 합니다.

## 단일 기준 소스와 배포 계보

과거 공개 서비스는 다음 두 계보가 결합된 상태였습니다.

| 계층 | 기준 소스 | SHA |
|---|---|---|
| 공개 Frontend | GitHub 배포 계보 | `aff0d70fecfe2969421d8895c30985ef497fae98` |
| 공개 Backend | Hugging Face Space | `f86f4fcb389ade069d6098bde0657c7b1cd2175b` |

두 응답 계약은 `backend/fixtures/`에 분리해 보존했습니다. 이 MVP부터는 이 GitHub 저장소를 단일 기준 소스로 삼아 `frontend/`와 `backend/`를 함께 관리합니다. 실제 호스팅이 분리되더라도 두 서비스는 같은 release tag와 integration commit에서 빌드해야 합니다.

`GET /version`은 다음을 노출합니다.

- release tag
- 개선 코드의 release commit
- schema version
- 과거 Frontend·Backend 기준 SHA
- UTC build time

## 프로젝트 구조

```text
structured-bloom-ai-service/
├── BASELINE.md
├── backend/
│   ├── fixtures/
│   ├── tests/test_mvp.py
│   ├── main.py
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/App.jsx
│   ├── src/workflow.js
│   ├── tests/workflow.test.mjs
│   └── package.json
└── README.md
```

## 로컬 실행

### 1. Backend

Windows PowerShell 기준:

```powershell
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API 문서: `http://127.0.0.1:8000/docs`
- 버전: `http://127.0.0.1:8000/version`

현재 MVP는 검토 가능한 결정론적 fallback을 사용하므로 OpenAI API key 없이 실행할 수 있습니다.

### 2. Frontend

새 PowerShell 창에서:

```powershell
cd frontend
npm ci
npm test
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm run dev -- --host 127.0.0.1
```

- 화면: `http://127.0.0.1:5173`

프로덕션 빌드:

```powershell
npm run build
npm run preview
```

## API

| Method | Path | 역할 |
|---|---|---|
| GET | `/version` | 릴리스·스키마·기준선 계보 |
| POST | `/v2/check-ins/summary` | 자기보고 보존, 가설형 요약 또는 안전 경로 |
| POST | `/v2/recommendations` | 확인된 요약을 바탕으로 행동 3개 반환 |
| POST | `/v2/outcomes` | 실행 상태와 전후 부담·도움 기록 |

## 검증 결과

```text
Backend pytest     8 passed
Frontend workflow  2 passed
Vite build          success
```

검증 항목:

- 공개 HF 응답과 GitHub Backend의 스키마·enum 차이 fixture
- `/version`의 합성 기준선 및 release metadata
- 자기보고 값과 감정 출처 보존
- 에너지·부담·시간 경계값
- 행동 정확히 3개, 가용 시간 이내, 서로 다른 예상 부담
- 위기 표현과 직접 안전 선택 시 일반 추천 차단
- 완료 기록의 필수값과 효과 보장 표현 차단
- 정상 폐루프와 urgent 상태 전이

## 안전·개인정보 원칙

- 의료적 진단·치료·상담을 제공하지 않습니다.
- AI 요약은 가설이며 사용자가 확인하거나 수정합니다.
- 위기 입력에서는 일반 추천을 계속하지 않습니다.
- 현재 MVP는 계정, 데이터베이스, 장기 심리 프로파일을 만들지 않습니다.
- 자유 텍스트와 민감정보를 분석 로그에 저장하지 않는 방향을 기본값으로 둡니다.

## 공개 전 남은 과제

- 실제 LLM 구조화 출력과 timeout·429·malformed JSON fallback
- 운영 CORS allowlist, rate limit, 로그 마스킹
- 개인정보 안내와 이벤트 보존·삭제 정책
- 위기 오탐 후 안전 확인·일반 흐름 복귀 UX
- 공식 도움 정보의 배포 직전 재검증
- Playwright E2E, 320px, 실기기, 키보드, 스크린리더
- 의존성 취약점 영향 분석
- Frontend·Backend 동일 release commit과 tag 검증

## 모바일 앱 방향

첫 단계는 반응형 웹을 기반으로 한 PWA입니다. 기존 React 코드를 재사용하면서 설치, 앱 아이콘, standalone 화면, 안전한 업데이트 경험을 검증할 수 있기 때문입니다. API 응답이나 자유 텍스트는 service worker에 캐시하지 않습니다.

PWA에서 모바일 완료율·설치율·재방문·오류율을 확인한 뒤 스토어 배포가 필요할 때만 Capacitor/TWA를 검토합니다. PWA 또는 Android 패키지는 별도 저장소와 별도 릴리스로 관리할 계획입니다.

## 디자인 방향

제공된 시각 참고 자료에서 다음 요소를 제품 언어로 추출했습니다.

- 따뜻한 크림 배경
- 코랄과 세이지 그린
- 튤립의 성장 은유
- 둥근 카드와 부드러운 그림자
- 감정·장소·시간을 빠르게 이해할 수 있는 단순 아이콘

참고 이미지는 현재 저장소에 포함하지 않았으며, 실제 제품 자산으로 채택할 때 파일 출처와 사용 권한을 함께 기록합니다.

## 면접에서 설명할 핵심

1. 작동하는 과거 배포를 없애지 않고 두 계보의 합성 기준선을 먼저 복원했습니다.
2. “심리 요소”를 질환 추정이 아니라 자기보고·확인권·작은 행동·전후 기록으로 번역했습니다.
3. 위기 경로와 비임상 표현을 기능 요구사항이자 테스트 조건으로 만들었습니다.
4. Frontend와 Backend를 한 저장소·한 릴리스로 통합해 버전 드리프트를 방지했습니다.
5. 구현 완료와 공개 운영 준비 완료를 구분하고 남은 위험을 문서화했습니다.

## Contact

- Developer: 김수진
- GitHub: <https://github.com/lightleaping>
- Email: workingskyroad@gmail.com
