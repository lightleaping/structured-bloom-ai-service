# Structured Bloom

[![CI](https://github.com/lightleaping/structured-bloom-ai-service/actions/workflows/ci.yml/badge.svg)](https://github.com/lightleaping/structured-bloom-ai-service/actions/workflows/ci.yml)

**복잡한 상태를 정리하고, 지금 실행할 수 있는 작은 행동으로 연결하는 웰빙 PWA**

[최종 MVP](https://s23.aiweb2026.site/mvp/) · [개선 전 버전](https://s23.aiweb2026.site/app/) · [API 문서](https://skyleaping-structured-bloom-api.hf.space/docs)

## 프로젝트 한눈에 보기

| | |
|---|---|
| 문제 | 지친 순간에는 긴 조언보다 지금 선택하고 시작할 수 있는 구체적인 행동이 필요합니다. |
| 해결 | 상태·가용 시간·원하는 변화·부담을 확인하고, 조건에 맞는 행동 3개를 비교·실행·회고하도록 설계했습니다. |
| 역할 | 문제 정의, UX, Frontend, Backend, API 설계, 테스트, 배포·운영을 혼자 완성했습니다. |
| 결과 | 최종 MVP 공개, Backend 9개·Web 40개 자동 테스트, CI·production build·보안 검증을 완료했습니다. |

## 제품 화면

| 조건을 한 번에 선택하는 모바일 입력 | 상태·조건을 반영한 최종 MVP | 실행 후 기록과 변화 확인 |
|---|---|---|
| ![상태, 사용 가능한 시간, 원하는 변화와 현재 부담을 선택하는 모바일 입력 화면](docs/images/mvp-mobile-input.jpg) | ![Structured Bloom 최종 MVP 화면](docs/images/mvp-desktop.png) | ![완료 기록과 최근 변화 그래프](docs/images/mvp-history.png) |

## 추천에서 실행까지 제품 흐름을 다시 설계했습니다

첫 버전은 `현재 기분 + 사용 가능 시간 → 행동 1개 추천`에서 끝났습니다. 피드백과 직접 사용하며 발견한 문제를 바탕으로, 추천을 확인하는 데서 그치지 않고 행동 완료까지 이어지도록 확장했습니다.

```text
상태·시간·원하는 변화·부담 입력
→ 공감형 요약 확인 또는 수정
→ 행동 3개 비교
→ 행동 선택
→ 단계별 실행과 타이머
→ 실행 후 부담·도움 정도 회고
→ 최근 기록과 변화 확인
```

핵심 행동은 `추천 클릭`이 아니라 **체크인 완료 → 행동 선택 → 실행 기록 완료**로 정의했습니다.

## 제품 판단을 코드로 구현했습니다

| 제품 판단 | 구현 |
|---|---|
| 서비스가 사용자의 상태를 단정하지 않도록 한다 | 요약을 먼저 보여 주고 사용자가 확인·수정한 뒤 추천 진행 |
| 선택지를 늘리기보다 비교 가능한 대안을 준다 | 시간·목표·부담 조건에 맞는 행동을 정확히 3개 반환 |
| 추천보다 실제 실행을 중심에 둔다 | 첫 행동, 단계별 진행, 타이머, 단축·건너뛰기, 완료 회고 제공 |
| 로그인 없이 바로 가치를 경험하게 한다 | 기록은 현재 브라우저에만 최대 30개 저장하고 최근 7회를 시각화 |
| 웰빙 서비스의 안전 경계를 지킨다 | 진단·치료·효과 보장 표현을 거부하고 위기 입력은 안전 안내로 전환 |

## 구현과 검증

```text
React PWA
  ├─ 체크인·요약 확인·행동 비교·실행·회고 UI
  ├─ localStorage 기록과 최근 변화 그래프
  └─ Service Worker 기반 설치·업데이트
          ↓ REST API
FastAPI + Pydantic
  ├─ 입력·응답 계약과 경계값 검증
  ├─ 시간·목표·부담 기반 추천 규칙
  └─ 안전 분기와 회고 응답
```

- Backend 제품 규칙과 API 계약: **9개 통과**
- Web 사용자 시나리오·PWA·상태 전이: **40개 통과**
- GitHub Actions에서 test·lint·production build·production dependency audit 자동 검증
- 최종 MVP와 기존 버전을 함께 공개해 개선 전후를 직접 비교

## 저장소 구조

```text
frontend/      React 기반 최종 MVP 소스와 40개 테스트
backend/       FastAPI·Pydantic API와 9개 테스트
mvp/           최종 공개 버전 배포 산출물
app/           개선 전 버전 비교용 배포 산출물
docs/images/   README 제품 화면
```

<details>
<summary><strong>API 전체 보기</strong></summary>

| Method | Endpoint | 역할 |
|---|---|---|
| `GET` | `/` | API 실행 상태 메시지 |
| `GET` | `/version` | 배포 버전과 schema |
| `GET` | `/health` | 서비스 상태 |
| `POST` | `/analyze` | 개선 전 버전 호환 분석 |
| `POST` | `/recommend` | 개선 전 버전 호환 추천 |
| `POST` | `/v2/check-ins/summary` | 공감형 요약 또는 안전 경로 |
| `POST` | `/v2/recommendations` | 조건에 맞는 행동 3개 |
| `POST` | `/v2/outcomes` | 실행 상태·회고 검증과 관찰 문장 |

최종 MVP는 v2 API를 사용합니다. 완료 기록은 서버가 아닌 브라우저 `localStorage`에 저장합니다.

</details>

<details>
<summary><strong>로컬 실행과 검증</strong></summary>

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
npm run lint
npm run build
npm run dev
```

</details>
