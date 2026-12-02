# WELLCOP LAB

박재필 대표 · AI 비서 인절미의 **개인 업무 현황판**. 현장·입찰·케어테크·AI 자동화를 한 화면에서 보고, 3D 미니월드에서 9개 존과 미니봇 10종을 움직이며, 비서에게 말로 지시할 수 있는 정적 웹앱입니다.

- **외부 CDN 0개** — three.js r160은 `assets/vendor/three/`에 직접 번들, 웹폰트 없이 시스템 폰트만 사용.
- **민감정보 0건** — 연락처·주소·계좌·이메일·사업자번호·계정·직원 실명·고객사 실명을 넣지 않았습니다. 고객사는 `비공개 고객사 A(공동주택)`처럼, 사람은 `부장 J · 교수 Y · 대표 H`처럼 역할+이니셜로만 표기합니다.
- **2026 크리스마스 에디션** — 딥 에메랄드·골드·크림슨 팔레트, canvas 눈(`prefers-reduced-motion`이면 정지), 3D 방마다 트리·선물·리스·가랜드·산타모자.
- **인쇄 최적화** — `@media print`에서 3D·대화·눈을 숨기고 A4 카드형 요약으로 출력.

## 파일 구조

```
wellcop/
├── index.html                 단일 진입점 (모바일 우선 반응형, 인쇄용 스타일 포함)
├── assets/
│   ├── data.js                프로젝트·KPI·타임라인·자동화·방명록·봇/존 메타데이터
│   ├── cyworld.js             싸이월드 프레임(카운터·BGM·미니룸 핫스팟·방명록) + 현황판 렌더링
│   ├── world3d.js             three.js r160 3D 미니월드 (9존·브리지·캐릭터·봇·날씨)
│   ├── bots-voice.js          미니봇 10종·회의 소집·음성 입출력·지시함·AI 두뇌
│   ├── miniroom.png           미니룸 배경(생성 이미지) — 3D 미지원 시 폴백에도 사용
│   └── vendor/three/
│       ├── three.module.js    three.js r160 (MIT)
│       └── LICENSE
├── worker-template.js         Cloudflare Worker 프록시 템플릿 (키는 서버 시크릿에만)
├── robots.txt                 검색엔진 수집 차단
└── README.md
```

## 로컬에서 보기

이 저장소는 **Private**입니다. GitHub Pages 공개 주소는 더 이상 제공되지 않으므로, 대표님 PC·폰에서는 아래 방법으로 엽니다.

### Windows PC — 가장 쉬운 방법

1. 압축을 풉니다.
2. `WELLCOP_LAB_실행.bat` 을 더블클릭합니다.
3. 브라우저가 `http://localhost:8765/` 로 자동으로 열립니다. (검은 창을 닫으면 서버가 꺼집니다)

Python이 없다면 `index.html` 을 그냥 더블클릭해도 됩니다. 이때 3D 미니월드만 사진 미니룸으로 대신 나오고 나머지(대표실 링크·현황판·비서·방명록)는 모두 동작합니다.

### Mac / 직접 명령으로

```bash
cd wellcop-lab
python3 -m http.server 8765
# 브라우저에서 http://localhost:8765/
```

### 폰(갤럭시)에서

- 같은 Wi-Fi에서 PC의 IP로 접속: PC에서 위 서버를 켠 뒤 폰 브라우저에 `http://<PC IP>:8765/` 입력.
- 또는 폰에 저장한 `index.html` 을 파일 관리자로 열기(3D 제외, 나머지 정상).

> `file://`로 열면 ES 모듈(3D)이 CORS로 막힙니다. 3D까지 보려면 HTTP 서버로 여세요.

## 주요 기능

| 영역 | 내용 |
| --- | --- |
| KPI 5개 | 진행 중 프로젝트 / 이번 주 일정 / 가동 중 자동화 / 대기·심사 / 완료 |
| 프로젝트 | 4개 카테고리 탭 + 검색 + 상태 배지, 카드 클릭 시 체크리스트·다음 할 일 상세 |
| 이번 주 | 월~일 7일 타임라인(요일 기준이라 매주 자동 갱신) + D-day 마감 |
| 자동화 | 6개 파이프라인, 다음 실행 시각 자동 계산, 결과물 패널 |
| 3D 월드 | 3×3 9존 + 브리지, 드래그 회전·휠/핀치 줌, 존 워프, 조명 무드 4종, 자동 회전, 전체화면, WASD·조이스틱 산책, 모니터/게시판 클릭 → HUD |
| 미니봇 | 10종 순찰·업무 모션, 클릭 시 담당 방·주기·다음 실행·상태, `💬 이 봇에게 지시` |
| 회의 | `📢 회의 소집` → 대표·인절미 + 봇 10종이 원탁에서 순서대로 브리핑(음성 선택) |
| 비서 | 음성 인식(ko-KR)·음성 출력, 내장 두뇌 / Worker / 개인 키 3모드, 화자 접두어 응답 |
| 지시함 | 대기중·전달완료, GitHub Issue 등록, `피클 전달용 복사` |
| 싸이월드 | TODAY IS · TODAY/TOTAL 카운터, Web Audio 합성 BGM, 미니 프로필, 일촌평 방명록, 미니룸 핫스팟 |
| 대표실 바로가기 | `assets/data.js` 의 `links` 에 등록한 외부 사이트를 미니 프로필 카드·미니룸·3D 대표실 HUD에서 새 탭으로 엽니다 |

## 저장 위치

- 방명록·지시함·설정(두뇌 모드·Worker URL·키·저장소)·방문 카운터는 **브라우저 localStorage**에만 저장됩니다.
- API 키는 localStorage에만 두고 저장소에는 절대 커밋하지 않습니다. 공용 PC에서는 ③ 키 모드를 쓰지 마세요.
- 3D 월드의 날씨는 Open-Meteo(실패 시 wttr.in)를 브라우저에서 직접 호출합니다. 그 외 외부 요청은 없습니다.

## GitHub Pages 배포 (과거 기록)

> 2026-12-02에 저장소를 **Private**으로 전환하면서 GitHub Pages(공개 주소)는 사용하지 않습니다. 아래는 기록용입니다.

- 저장소: <https://github.com/sk01075577171-ctrl/wellcop> (Private)
- 개인 페이지: <https://sk01075577171-ctrl.github.io/wellcop/> (Private 전환 후 404)

```bash
git remote add origin https://github.com/sk01075577171-ctrl/wellcop.git   # 이미 있으면 set-url
git push -u origin main
```

1. Settings → Pages 에서 **Source: Deploy from a branch**, 브랜치 `main` / 폴더 `/ (root)` 선택 후 Save.
2. `.nojekyll` 파일이 있으므로 Jekyll 처리 없이 정적 파일 그대로 게시됩니다.
3. 배포 후 라이브에서 콘솔 오류 0건, 3D 로딩, 인쇄 미리보기를 확인합니다.

## 데이터 수정

`assets/data.js` 한 곳만 고치면 화면 전체가 따라옵니다. 값을 추가할 때도 **민감정보 금지** 규칙을 지켜 주세요.

```js
{ id:'p-new', cat:'field', title:'...', client:'비공개 고객사 D (…)', status:'진행중',
  progress:30, due:'2026-12-31', owner:'부장 J', people:['부장 J'],
  summary:'...', tasks:[{t:'...', done:false}], next:'...', tags:['...'], updated:'2026-12-02' }
```

대표실 바로가기 링크는 `data.links` 배열에 `{ id, label, short, emoji, desc, url }`로 추가하면
미니 프로필 카드·미니룸·3D 대표실 HUD에 함께 나타납니다.

## 라이선스

three.js r160 — MIT (`assets/vendor/three/LICENSE`). 그 외 코드·이미지는 이 저장소의 소유자용입니다.
