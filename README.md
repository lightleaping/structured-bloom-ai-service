# Structured Bloom

[![CI](https://github.com/lightleaping/structured-bloom-ai-service/actions/workflows/ci.yml/badge.svg)](https://github.com/lightleaping/structured-bloom-ai-service/actions/workflows/ci.yml)

**복잡한 마음을 정리하고, 지금 실행할 수 있는 작은 행동 하나로 연결하는 웰빙 서비스**

[서비스 사용하기](https://s23.aiweb2026.site/mvp/) · [기존 버전 비교](https://s23.aiweb2026.site/app/) · [API 문서](https://skyleaping-structured-bloom-api.hf.space/docs)

> **Final MVP** · 현재 공개·제출 기준은 `/mvp/`입니다. `/app/`은 개선 전후를 비교하기 위한 초기 버전입니다.

## 한눈에 보기

| | |
|---|---|
| 문제 | 지친 순간에는 긴 조언보다 지금 바로 선택하고 실행할 수 있는 작은 행동이 필요합니다. |
| 제품 | 사용자의 문장을 공감형 요약으로 확인하고, 시간·목표·부담에 맞는 행동 3개 중 하나를 실행하도록 돕습니다. |
| 역할 | 개인 프로젝트로 문제 정의, UX, Frontend, Backend, API 설계, 테스트, 배포·운영을 전담했습니다. |
| 운영 | 최종 MVP를 `/mvp/`에 공개하고, `/app/`에는 비교용 초기 버전을 유지합니다. |
| 검증 | Backend 제품 규칙 9개, Web 사용자 시나리오·PWA·상태 전이 40개를 자동 검증합니다. |

## 제품 화면

| 상태 입력과 조건 선택 | 모바일 시작 화면 | 실행 후 기록과 변화 확인 |
|---|---|---|
| ![상태와 사용 가능한 시간, 원하는 변화, 현재 부담을 입력하는 최종 MVP 화면](docs/images/mvp-desktop.png) | ![모바일에서 실행한 Structured Bloom 최종 MVP 화면](docs/images/mvp-mobile.png) | ![완료 기록과 최근 변화 그래프를 확인하는 화면](docs/images/mvp-history.png) |

## 피드백과 자체 점검을 제품으로 바꾼 과정

첫 공개 버전은 입력을 분석해 추천 하나를 보여 주는 데서 끝났습니다. 과제 공개 후 받은 피드백과 개선 전후를 모두 본 교수의 의견, 그리고 직접 흐름을 점검하며 발견한 문제를 바탕으로 기존 디자인의 장점은 유지하면서 행동 완료까지 이어지는 구조로 확장했습니다.

| 확인한 문제·요구 | 제품에 반영한 변화 |
|---|---|
| 실제 심리 요소가 부족하다는 피드백 | 자기보고 → 공감형 요약 확인·수정 → 부담에 맞는 추천 → 실행 전후 회고로 흐름 확장 |
| AI가 사용자를 단정하지 않아야 한다 | 요약을 가설형 문장으로 제시하고 사용자가 확인·수정 |
| 좀 더 구체적으로 도와주는 UI가 필요하다는 피드백 | 선택한 행동을 한 단계씩 안내하고 `20초 실행`·`10초로 단축`·`단계 건너뛰기`·`완료`를 분리하며 타이머 종료를 소리와 진동으로 안내 |
| 이전 변화도 확인하고 싶다 | 브라우저에 최근 30개 기록, 최근 7회 변화 그래프, 브라우저 기록 초기화 제공 |
| 모바일에서 긴 세로 목록은 탐색이 어렵다 | 실행 흐름은 한 화면씩 좌우 스와이프하고, 누적 기록은 별도 페이지에서 세로 스크롤 |
| 설치 없이 앱처럼 쓰고 싶다 | 홈 화면 설치와 새 버전 자동 갱신을 지원하는 PWA 제공 |

## 핵심 제품 흐름

```text
현재 상태·가용 시간·원하는 변화 입력
→ 공감형 요약 확인 또는 수정
→ 조건에 맞는 행동 3개 비교
→ 행동 1개 선택
→ 한 단계씩 실행·타이머·시간 단축·단계 건너뛰기
→ 실행 후 부담과 도움 정도 기록
→ 최근 변화 확인 또는 브라우저 기록 초기화
```

핵심 행동을 `체크인 완료 → 행동 선택 → 실행 기록 완료`로 정의했습니다. 화면 방문이나 추천 클릭보다 사용자가 실제 행동을 마쳤는지를 제품의 중심에 두었습니다.

## 버전 기준

| 경로 | 용도 | 상태 |
|---|---|---|
| `/mvp/` | 입력 확장, 요약 확인·수정, 행동 비교·실행, 전후 회고와 기록 | **최종 공개 버전** |
| `/app/` | `현재 기분 + 사용 가능 시간 → 행동 1개 추천` 흐름 | 개선 전 비교용 |

현재 검증한 범위는 제품 흐름, API 계약, 안전 분기, PWA 동작과 배포 가능 여부입니다. 개선 버전의 실제 사용자 효과나 지속 사용성은 아직 검증하지 않았으며, 이후 사용자 피드백과 행동 데이터를 통해 확인할 과제로 남겨 두었습니다.

## 제품과 기술을 함께 설계한 결정

| 결정 | 이유 |
|---|---|
| React 상태 기반 단계 UI | 확인·수정·선택·회고가 이어지는 흐름을 명확하게 관리 |
| FastAPI + Pydantic 계약 | 입력 경계와 응답 구조를 코드로 보장하고 Frontend와 독립적으로 검증 |
| 요약·추천·회고 API 분리 | 단계별 입력·응답 계약과 실패 지점을 독립적으로 검증 |
| 규칙 기반 추천 엔진 | 시간·부담·목표 조건과 안전 규칙을 일관되게 재현 |
| localStorage 기록 | 로그인 없이 가치를 빠르게 검증하면서 입력을 서버에 축적하지 않음 |
| PWA + 버전 캐시 | 네이티브 앱 개발 전에 홈 화면 설치와 반복 접근을 지원하고, HTML·JS·CSS는 네트워크 우선으로 갱신 |
| 기존 `/app/` 계약 유지 | 초기 공개 버전을 보존하면서 `/mvp/`에서 개선 전후를 비교 |

## 신뢰할 수 있는 동작

- 최종 MVP의 v2 입력은 응답 생성에만 사용하며 서버 데이터베이스에 저장하지 않습니다.
- 완료 기록은 현재 브라우저에만 최대 30개 저장되며 `나의 기록`에서 확인·초기화할 수 있습니다.
- 추천 응답 계약은 진단·치료·효과 보장 표현을 거부하도록 검증합니다.
- 위기 표현 또는 직접적인 위험 응답이 들어오면 일반 추천을 중단하고 112·119·109 안내를 반환합니다.

## 구조

```text
frontend/
├── src/App.jsx          # 체크인·추천·실행·회고 UI
├── src/workflow.js      # 정상 흐름과 안전 경로 상태 전이
├── public/sw.js         # 버전 캐시 정리와 설치형 앱 자동 업데이트
└── tests/               # 30개 제품 시나리오 + PWA 8개 + 상태 전이 2개

backend/
├── app/models.py        # 요청·응답 계약과 입력 검증
├── app/service.py       # 공감형 요약, 추천 규칙, 안전 분기
├── main.py              # API 라우팅과 릴리스 정보
└── tests/test_mvp.py    # API·제품 규칙 9개

app/                     # 비교 가능한 기존 공개 버전
mvp/                     # 최종 MVP 배포 산출물
docs/images/             # README용 최종 MVP 화면
```

## API

| Method | Endpoint | 역할 |
|---|---|---|
| `GET` | `/` | API 실행 상태 메시지 반환 |
| `GET` | `/version` | 배포 버전과 schema 확인 |
| `GET` | `/health` | 서비스 상태와 기존 OpenAI 연동 여부 확인 |
| `POST` | `/analyze` | 기존 공개 버전 호환 |
| `POST` | `/recommend` | 기존 입력을 한 문장의 추천 형식으로 반환 |
| `POST` | `/v2/check-ins/summary` | 공감형 요약 또는 안전 경로 반환 |
| `POST` | `/v2/recommendations` | 확인된 조건에 맞는 행동 3개 반환 |
| `POST` | `/v2/outcomes` | 실행 상태·회고 입력을 검증하고 관찰 문장 반환 |

최종 MVP는 v2 API를 사용합니다. `/analyze`와 `/recommend`는 `/app/` 호환을 위해 남겨 둔 기존 API입니다. 실행 기록의 영구 저장은 API가 아니라 브라우저 `localStorage`가 담당합니다.

## 실행과 검증

```powershell
# Backend
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m uvicorn main:app --reload --port 8000

# Frontend
cd ../frontend
npm ci
$env:VITE_API_BASE_URL='http://127.0.0.1:8000'
npm test
npm run dev
```

```powershell
npm run lint
npm run build
npm audit --omit=dev
```

검증 결과: Backend 9개, Web 40개 테스트와 lint·production build를 통과했습니다.

## Contact

[GitHub](https://github.com/lightleaping) · [Email: workingskyroad@gmail.com]
