# Structured Bloom

복잡한 마음을 정리하고, 지금 실행할 수 있는 작은 행동 하나로 연결하는 모바일 웰빙 서비스입니다.

[개선 MVP 실행](https://s23.aiweb2026.site/mvp/) · [기존 공개 서비스](https://s23.aiweb2026.site/app/) · [API 상태](https://skyleaping-structured-bloom-api.hf.space/health)

## 제품 한눈에 보기

| 항목 | 내용 |
|---|---|
| 사용자 문제 | 지친 순간에는 긴 조언보다 지금 선택하고 실행할 수 있는 작은 행동이 필요하다 |
| 해결 방식 | 사용자의 문장을 공감형 요약으로 되돌려 확인받고, 조건에 맞는 행동 3개 중 하나를 실행하게 한다 |
| 담당 범위 | 문제 정의, UX, Frontend, Backend, API 계약, 테스트, PWA·배포 |
| 기술 | React, Vite, FastAPI, Pydantic, pytest, PWA |
| 검증 | 사용자 시나리오·PWA·상태 전이 40/40 통과, production build 통과 |

## 사용자 흐름

```text
현재 상태 입력
→ 사용할 시간·원하는 변화·부담 선택
→ 공감형 요약 확인 또는 수정
→ 조건에 맞는 행동 3개 확인
→ 행동 1개 선택·실행
→ 실행 후 부담과 도움 정도 기록
→ 브라우저 안에서 최근 변화 확인
```

데스크톱에서는 추천 3개를 세로로 비교하고, 모바일에서는 한 장씩 좌우로 넘겨 선택합니다. 같은 기능을 화면 크기에 맞는 탐색 방식으로 제공했습니다.

## 핵심 제품 판단

### AI의 판단보다 사용자의 확인을 우선한다

요약은 진단이 아니라 “이렇게 이해했어요”라는 가설입니다. 사용자가 내용을 확인하거나 직접 수정한 뒤에만 추천으로 진행합니다.

### 결과 화면보다 행동 완료를 본다

핵심 퍼널을 `체크인 완료 → 행동 선택 → 실행 기록 완료`로 정의했습니다. 추천을 읽는 데서 끝내지 않고, 부담이 낮은 첫 행동과 회고까지 하나의 흐름으로 연결했습니다.

### 안전 경계를 제품 흐름에 포함한다

명시적인 위기 표현은 일반 추천과 분리해 즉시 도움 경로를 안내합니다. 응답에서 진단·치료·효과 보장 표현을 사용하지 않습니다.

## 개선 전과 후

| 기존 공개 서비스 | 개선 MVP |
|---|---|
| AI가 입력을 분석해 결과를 제시 | 사용자가 요약을 확인·수정 |
| 추천 1개를 읽고 종료 | 행동 3개 비교 후 1개 실행 |
| 실행 결과를 확인하기 어려움 | 실행 전후 부담·도움 기록 |
| 데스크톱 중심 결과 화면 | 모바일 스와이프와 PWA 설치 지원 |
| 단일 분석 요청 | 요약·추천·회고를 분리한 API 계약 |

기존 공개본 `/app/`은 비교 가능한 기준선으로 보존하고, 개선본은 `/mvp/`에 분리했습니다.

## 개인정보와 기록

- 입력 내용은 다른 사용자에게 공개되지 않습니다.
- 응답 생성을 위해 API로 전송하지만 서버 데이터베이스에는 저장하지 않습니다.
- 완료 기록은 현재 브라우저의 로컬 저장소에 최대 30개만 보관하며 사용자가 삭제할 수 있습니다.
- 이 서비스는 의료 진단이나 치료를 제공하지 않습니다.

## 코드 구조

```text
backend/
├── app/models.py       # API 계약과 입력 경계
├── app/service.py      # 공감형 요약, 안전 분기, 추천, 회고
├── main.py             # FastAPI 라우팅과 버전 정보
└── tests/              # API·제품 규칙 회귀 테스트

frontend/
├── src/App.jsx         # 체크인부터 기록까지의 제품 UI
├── src/App.css         # 데스크톱 스크롤·모바일 스와이프 반응형 UI
├── src/workflow.js     # 정상·안전 상태 전이
└── tests/              # 30개 제품 시나리오와 PWA·흐름 테스트

mvp/                    # GitHub Pages 배포 산출물
```

## API

| 경로 | 역할 |
|---|---|
| `GET /version` | 릴리스·commit·schema 확인 |
| `POST /analyze` | 기존 공개 서비스 계약 유지 |
| `POST /v2/check-ins/summary` | 입력을 보존한 공감형 요약 또는 안전 경로 |
| `POST /v2/recommendations` | 확인된 조건에 맞는 행동 3개 반환 |
| `POST /v2/outcomes` | 실행 결과 검증 |

## 검증

```powershell
cd backend
python -m pytest -q

cd ../frontend
npm ci
npm test
npm run lint
npm run build
```

Frontend 통합 테스트는 실제 배포 API까지 호출해 정상 입력, 다섯 가지 목표, 시간·부담 경계, 수정·재추천, 위기 분기, 회고와 로컬 기록을 검증합니다.

## 로컬 실행

```powershell
cd backend
uvicorn main:app --reload --port 8000

cd ../frontend
$env:VITE_API_BASE_URL='http://127.0.0.1:8000'
npm run dev
```

다음 제품 실험은 모바일 설치 후 `체크인 완료 → 행동 선택 → 실행 기록 완료` 전환율과 반복 사용 여부를 확인하는 것입니다. 네이티브 앱 전환은 그 근거가 확인된 뒤 결정합니다.

## Contact

[GitHub · lightleaping](https://github.com/lightleaping) · [workingskyroad@gmail.com](mailto:workingskyroad@gmail.com)
