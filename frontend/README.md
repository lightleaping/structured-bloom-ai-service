# Structured Bloom Frontend

사용자의 현재 상태를 공감형 요약으로 확인하고, 실행 가능한 행동 하나와 회고까지 연결하는 React·Vite Frontend입니다.

## 주요 흐름

```text
상태·시간·목표·부담 입력
→ POST /v2/check-ins/summary
→ 요약 확인 또는 수정
→ POST /v2/recommendations
→ 행동 선택·단계별 실행·타이머
→ POST /v2/outcomes
→ 현재 브라우저에 회고 저장
```

- 데스크톱: 추천 카드 3개를 세로 스크롤로 비교
- 모바일: 실행 흐름은 한 화면씩 좌우 스와이프하고 누적 기록은 세로 스크롤
- PWA: 홈 화면 설치와 독립 실행 지원
- 실행: 20초 타이머, 10초 단축, 단계 건너뛰기, 완료를 각각 분리
- 기록: 최근 30개를 로컬 저장하고 최근 7회를 그래프로 표시하며 브라우저에서 직접 초기화
- 안전: 명시적 위기 입력을 일반 추천과 분리

## 실행

```powershell
npm ci
$env:VITE_API_BASE_URL='http://127.0.0.1:8000'
npm run dev
```

## 검증

```powershell
npm test
npm run lint
npm run build
```

테스트는 30개 제품 시나리오, 8개 PWA 규칙, 2개 상태 전이를 검증합니다. 전체 제품 설명과 Backend 실행 방법은 상위 [README](../README.md)를 참고하세요.
