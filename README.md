# Structured Bloom

**현재 상태와 여유 시간을 입력하고, 지금 할 수 있는 행동 세 가지를 비교해 하나를 선택하는 설치형 웹 앱입니다.**

수업 과제로 시작해 피드백을 반영한 화면 설계, React와 FastAPI 개발, 테스트와 배포까지 혼자 맡았습니다.

[최종 MVP](https://s23.aiweb2026.site/mvp/) · [개선 전 버전](https://s23.aiweb2026.site/app/) · [API 문서](https://skyleaping-structured-bloom-api.hf.space/docs)

## 한 가지 추천에서 세 가지 선택지로

| 버전 | 사용자 경험 | 구현 |
| --- | --- | --- |
| 초기 버전 | 현재 기분과 여유 시간을 입력하면 한 가지 행동을 추천합니다. | [OpenAI API 연동과 대체 처리](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/backend/app/legacy.py) |
| 개선 버전(v2) | 원하는 변화와 부담 수준을 추가로 입력하고 요약을 확인·수정한 뒤 세 가지 행동을 비교합니다. | [입력값을 문장으로 조합하고 조건에 맞춰 행동을 선별하는 규칙](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/backend/app/service.py) |

[입력과 확인 화면](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/frontend/src/App.jsx) → [FastAPI 경로](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/backend/main.py) → [요청·응답 형식](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/backend/app/models.py) · [사용자 시나리오 테스트](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/frontend/tests/mvp-scenarios.test.mjs) · [자동 검증 설정](https://github.com/lightleaping/structured-bloom-ai-service/blob/f787f7360dbac6b550afa40f0d31142f79177a2e/.github/workflows/ci.yml)

[제품 화면](#제품-화면) · [로컬 실행과 검증](#구조)

## 사용자의 글과 피드백을 기능으로 바꿨습니다

첫 버전을 수업 과제로 웹에 공개하고 교수님께 보여 드렸습니다. 당시 흐름은 `현재 기분 + 사용 가능 시간 → 행동 1개 추천`으로 끝났습니다. 받은 피드백과 직접 사용하며 발견한 문제를 바탕으로, 사용자가 자신의 상태를 확인하고 행동을 마칠 수 있는 제품으로 다시 설계했습니다.

| 발견한 문제·피드백 | 제품에 반영한 변화 |
|---|---|
| 실제 심리 요소가 부족하다 | 상태 자기보고와 공감형 요약 확인·수정 추가 |
| 추천이 더 구체적이어야 한다 | 행동 3개 비교, 첫 행동, 단계별 실행과 타이머 제공 |
| 실행 뒤 변화를 확인할 방법이 없다 | 부담·도움 정도 회고와 최근 7회 변화 그래프 추가 |
| 모바일에서 긴 흐름을 따라가기 어렵다 | 한 화면씩 선택·실행하고 기록은 별도 화면에서 확인 |

개선 전후를 모두 본 교수님께 **디자인이 깔끔하게 잘 반영됐다**는 피드백을 받았습니다.

## 행동 선택부터 실행과 회고까지

```text
상태·시간·원하는 변화·부담 입력
→ 공감형 요약 확인 또는 수정
→ 행동 3개 비교
→ 행동 선택
→ 단계별 실행과 타이머
→ 실행 후 부담·도움 정도 회고
→ 최근 기록과 변화 확인
```

화면 방문이나 추천 클릭 대신 체크인 완료 → 행동 선택 → 실행 기록 완료를 핵심 행동으로 정의했습니다. 사용자가 실행 후 부담과 도움 정도를 기록하고, 최근 기록과 변화를 직접 돌아볼 수 있도록 구성했습니다.

## 제품 화면

| 조건을 한 번에 선택하는 모바일 입력 | 상태·조건을 반영한 최종 MVP | 실행 후 기록과 변화 확인 |
|---|---|---|
| ![상태, 사용 가능한 시간, 원하는 변화와 현재 부담을 선택하는 모바일 입력 화면](docs/images/mvp-mobile-input.jpg) | ![Structured Bloom 최종 MVP 화면](docs/images/mvp-desktop.png) | ![완료 기록과 최근 변화 그래프](docs/images/mvp-history.png) |

## 주요 설계 결정

| 판단 | 구현 |
|---|---|
| 서비스가 사용자의 상태를 단정하지 않아야 한다 | 요약을 먼저 보여 주고 사용자가 확인·수정한 뒤 추천 진행 |
| 선택지를 늘리기보다 비교 가능한 대안을 제공해야 한다 | 시간·목표·부담 조건에 맞는 행동을 정확히 3개 반환 |
| 추천보다 실행의 진입 장벽을 낮춰야 한다 | 첫 행동, 단계별 안내, 타이머, 단축·건너뛰기, 완료 회고 제공 |
| 로그인 없이 바로 경험할 수 있어야 한다 | 기록을 현재 브라우저에 저장하고 최근 변화를 시각화 |
| 웰빙 서비스의 안전 경계를 지켜야 한다 | 진단·치료·효과 보장 표현을 거부하고 위기 입력은 안전 안내로 전환 |

## 기술 선택 이유

| 기술 | 선택 이유 |
|---|---|
| React | 확인·수정·선택·실행·회고로 이어지는 상태 기반 UI 관리 |
| FastAPI + Pydantic | 입력 경계와 응답 계약을 코드로 보장하고 화면과 독립적으로 검증 |
| 규칙 기반 추천 | 시간·목표·부담과 안전 규칙을 일관되게 재현 |
| localStorage | 로그인 없이 반복 사용과 기록 경험을 빠르게 구현 |
| PWA + Service Worker | 별도 설치 과정 없이 앱처럼 접근하고 새 버전을 자동 반영 |

- Backend 제품 규칙·API 계약 **9개 통과**
- Web 사용자 시나리오·PWA·상태 전이 **40개 통과**
- GitHub Actions에서 test·lint·production build·production dependency audit 자동 검증
- 최종 MVP와 개선 전 버전을 함께 공개해 변화 전후를 직접 비교

## 구조

```text
frontend/      React 기반 최종 MVP 소스와 40개 테스트
backend/       FastAPI·Pydantic API와 9개 테스트
mvp/           최종 공개 버전 배포 산출물
app/           개선 전 버전 비교용 배포 산출물
docs/images/   README 제품 화면
```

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
