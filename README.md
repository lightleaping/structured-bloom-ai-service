# Structured Bloom

**복잡한 마음을 정리하고, 지금 실행할 수 있는 작은 행동 하나로 연결하는 웰빙 서비스**

[서비스 사용하기](https://s23.aiweb2026.site/mvp/) · [기존 버전 비교](https://s23.aiweb2026.site/app/) · [API 문서](https://skyleaping-structured-bloom-api.hf.space/docs)

## 한눈에 보기

| | |
|---|---|
| 문제 | 지친 순간에는 긴 조언보다 지금 바로 선택하고 실행할 수 있는 작은 행동이 필요합니다. |
| 제품 | 사용자의 문장을 공감형 요약으로 확인하고, 시간·목표·부담에 맞는 행동 3개 중 하나를 실행하도록 돕습니다. |
| 역할 | 개인 프로젝트로 문제 정의, UX, Frontend, Backend, API 설계, 테스트, 배포·운영을 전담했습니다. |
| 운영 | 공개 서비스와 개선 MVP를 함께 운영해 변화 전후를 직접 비교할 수 있습니다. |
| 검증 | Backend 제품 규칙 9개, Web 사용자 시나리오·PWA·상태 전이 40개를 자동 검증합니다. |

## 사용자 반응을 제품으로 바꾼 과정

첫 공개 버전은 입력을 분석해 추천 하나를 보여 주는 데서 끝났습니다. 사용 과정에서 확인한 요구를 기준으로, 기존 디자인의 장점은 유지하면서 행동 완료까지 이어지는 흐름으로 개선했습니다.

| 확인한 요구 | 제품에 반영한 변화 |
|---|---|
| AI가 사용자를 단정하지 않아야 한다 | 요약을 가설형 문장으로 제시하고 사용자가 확인·수정 |
| 추천을 읽는 것보다 실행이 중요하다 | 조건이 다른 행동 3개를 비교하고 하나를 선택·완료 |
| 이전 변화도 확인하고 싶다 | 브라우저에 최근 30개 기록, 최근 7회 변화 그래프 제공 |
| 모바일에서 긴 세로 목록은 탐색이 어렵다 | 웹은 세로 비교, 모바일은 스크롤 없는 단계별 화면과 추천 카드를 한 장씩 스와이프 |
| 설치 없이 앱처럼 쓰고 싶다 | 홈 화면 설치와 새 버전 자동 갱신을 지원하는 PWA 제공 |

## 핵심 제품 흐름

```text
현재 상태·가용 시간·원하는 변화 입력
→ 공감형 요약 확인 또는 수정
→ 조건에 맞는 행동 3개 비교
→ 행동 1개 선택·실행
→ 실행 후 부담과 도움 정도 기록
→ 최근 변화 확인
```

핵심 행동을 `체크인 완료 → 행동 선택 → 실행 기록 완료`로 정의했습니다. 화면 방문이나 추천 클릭보다 사용자가 실제 행동을 마쳤는지를 제품의 중심에 두었습니다.

## 제품과 기술을 함께 설계한 결정

| 결정 | 이유 |
|---|---|
| React 상태 기반 단계 UI | 확인·수정·선택·회고가 이어지는 흐름을 명확하게 관리 |
| FastAPI + Pydantic 계약 | 입력 경계와 응답 구조를 코드로 보장하고 Frontend와 독립적으로 검증 |
| 요약·추천·회고 API 분리 | 각 단계의 실패 지점과 사용자 행동을 분리해 관찰 가능 |
| 규칙 기반 추천 엔진 | 시간·부담·목표 조건과 안전 규칙을 일관되게 재현 |
| localStorage 기록 | 로그인 없이 가치를 빠르게 검증하면서 입력을 서버에 축적하지 않음 |
| PWA + 버전 캐시 | 네이티브 앱 개발 전에 설치·반복 사용을 검증하고, HTML·JS·CSS는 네트워크 우선으로 갱신 |
| 기존 `/app/` 계약 유지 | 운영 중인 사용자 경로를 깨뜨리지 않고 `/mvp/`에서 개선안을 검증 |

## 신뢰할 수 있는 동작

- 입력 내용은 다른 사용자에게 공개되지 않으며 서버 데이터베이스에 저장하지 않습니다.
- 완료 기록은 현재 브라우저에만 최대 30개 저장되고 사용자가 직접 삭제할 수 있습니다.
- 진단·치료·효과 보장 표현을 제품 응답에서 사용하지 않습니다.
- `/version`에서 릴리스, commit, API schema를 확인할 수 있습니다.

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
mvp/                     # 개선 MVP 배포 산출물
```

## API

| Method | Endpoint | 역할 |
|---|---|---|
| `GET` | `/version` | 배포 버전과 schema 확인 |
| `POST` | `/analyze` | 기존 공개 버전 호환 |
| `POST` | `/v2/check-ins/summary` | 공감형 요약 또는 안전 경로 반환 |
| `POST` | `/v2/recommendations` | 확인된 조건에 맞는 행동 3개 반환 |
| `POST` | `/v2/outcomes` | 실행 결과 검증 |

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
```

## Contact

[GitHub](https://github.com/lightleaping) · [Email: workingskyroad@gmail.com]
