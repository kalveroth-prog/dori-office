# 돌이 오피스 · Dori Office

미러스톤 AI 비서 **돌이**의 운영 현황판. 정적 페이지 하나로 돌아가고, 스마트폰 브라우저에서 **홈 화면에 추가**하면 앱처럼 열립니다.

- 라이브: https://kalveroth-prog.github.io/dori-office/
- 데이터: `status.json` 하나만 고치면 화면이 자동으로 다시 그려집니다.

## 원칙

이 저장소는 공개되어 있습니다. **운영 현황(채널·건수·상태)만** 담습니다.

- 개인정보(이름·연락처·주소), 고객·발주처명, 매출·견적·부채 금액, 개인사는 넣지 않습니다.
- 숫자는 "건수·상태"까지만. 금액은 쓰지 않습니다.

## 구조

```
index.html      화면 마크업 (탭 3개: 홈 / 일정·루틴 / 체크)
styles.css      모바일 퍼스트 스타일 (390px 기준, 최대 430px 앱 셸)
app.js          status.json fetch → 렌더링, 탭 전환, 새로고침
status.json     현황 데이터 (여기만 갱신)
manifest.json   PWA 설정 (앱 이름·아이콘·테마)
sw.js           오프라인 캐시 (페이지·status.json은 네트워크 우선)
img/            배너 일러스트, 앱 아이콘 192·512, 파비콘
```

## status.json 갱신 방법

```jsonc
{
  "updated_label": "2026.11.30 18:10",   // 화면에 표시되는 갱신 시각
  "bubble": "오늘 블로그 #16·경품 7건 완료! 루틴 정상 가동 중",
  "channels": [ { "id": "blog", "name": "...", "state": {"label":"발행 완료","tone":"ok"}, ... } ],
  "routines": [ { "time": "08:00", "title": "...", "state": "done" } ],
  "upcoming": [ { "day": "내일", "time": "08:05", "title": "..." } ],
  "checks":   [ { "tag": "확인 대기", "tone": "wait", "title": "..." } ]
}
```

- `state.tone`: `ok` · `warn` · `info`
- `routines[].state`: `done` · `next`
- `checks[].tone`: `wait` · `plan` · `info` · `done`
- 요약 지표 4칸(가동 채널·오늘 완료·예정 루틴·상태)은 데이터에서 자동 계산됩니다.

수정 후 `git commit && git push` 하면 1분 안에 라이브에 반영됩니다. 화면 우측 상단 **LIVE** 배지를 누르면 즉시 새로고침됩니다.

## 홈 화면에 추가

- **Android(Chrome)**: 주소창 오른쪽 `⋮` → **홈 화면에 추가**
- **iPhone(Safari)**: 공유 `⬆` → **홈 화면에 추가**

## 로컬 미리보기

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## 배포

GitHub Pages (branch `main`, `/` 루트). 빌드 과정 없음.
