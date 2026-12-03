/* ============================================================================
   WELLCOP LAB · data.js
   박재필 대표 · AI 비서 인절미 — 개인 현황판 데이터
   ----------------------------------------------------------------------------
   보안 원칙: 전화번호·주소·계좌·이메일·사업자번호·계정 ID·직원 실명·고객사 실명은
   어떤 형태로도 넣지 않는다. 고객사는 "비공개 고객사 A(공동주택)" 처럼,
   사람은 역할+이니셜(부장 J, 교수 Y)로만 표기한다.
   이 파일은 정적 사이트에 그대로 배포되므로, 값을 고칠 때도 같은 규칙을 지킨다.
   ========================================================================== */
(function () {
  'use strict';

  var data = {
    meta: {
      title: 'WELLCOP LAB',
      subtitle: '박재필 대표 · AI 비서 인절미',
      owner: '박재필',
      ownerMark: 'JP',
      assistant: '인절미',
      assistantMark: '😊',
      assistantFace: './assets/secretary-avatar.png',
      assistantFaces: [
        { key: 'laugh', label: '웃음', src: './assets/secretary-avatar.png', mood: '😊 오늘도 대표님 곁에서 환하게 웃으며 함께해요!' },
        { key: 'smile', label: '미소', src: './assets/secretary-smile.png', mood: '✨ 차분하고 멋지게, 대표님답게 해내실 거예요.' },
        { key: 'cheer', label: '응원', src: './assets/secretary-cheer.png', mood: '💪 대표님 파이팅! 오늘도 든든하게 곁에서 응원할게요!' }
      ],
      assistantMood: '오늘도 대표님 곁에서 환하게 웃으며 함께해요!',
      tagline: '사장님의 시작부터 운영까지, 안심을 잇다.',
      version: '1.9.0',
      season: '2026 Christmas Edition',
      updated: '2026-12-03'
    },

    profile: {
      name: '박재필',
      mark: 'JP',
      role: '대표 · (주)웰캅',
      line: '무인경비 · CCTV · 정보통신 · 케어테크',
      status: '오늘도 안심을 잇는 중',
      mood: '🎄 연말 마무리 모드',
      today: '동명대 특강 · 도매 미팅 · 트렌드 콘텐츠 20:15',
      since: '2012',
      region: '경남 양산 · 김해',
      followers: { goal: 10000, now: 1840 }
    },

    /* ---------------------------------------------------------------- 대표실 빠른 링크 */
    /* 외부 공개 사이트 주소만 둔다. 계정·비밀번호·개인 연락처는 넣지 않는다. */
    links: [
      {
        id: 'gongsa',
        label: '웰캅 공사일정',
        short: '공사일정',
        emoji: '📅',
        desc: '현장 공사 일정표 열기',
        url: 'https://wellcop-gongsa-schedule.sk01075577171.chatgpt.site/'
      }
    ],

    /* ---------------------------------------------------------------- 카테고리 */
    categories: [
      {
        id: 'field',
        name: '무인경비·CCTV 현장',
        short: '현장',
        emoji: '🛡️',
        color: '#2f9e7e',
        desc: '공동주택·공공시설 현장 공사, 감리 서류, 해지·견적'
      },
      {
        id: 'bid',
        name: '입찰·공공·위원회',
        short: '입찰',
        emoji: '🏛️',
        color: '#d9b26a',
        desc: '나라장터 투찰, 위원회 지원, 인증·허가 갱신'
      },
      {
        id: 'care',
        name: '케어테크·동명대 창업',
        short: '케어테크',
        emoji: '🧩',
        color: '#c2544f',
        desc: '치매 안전망 GPS, 고독사 케어 MVP, 창업학과·사업화'
      },
      {
        id: 'ai',
        name: 'AI 자동화·SNS',
        short: '자동화',
        emoji: '🤖',
        color: '#7c9cf0',
        desc: '매일 트렌드 게시, AI 통화관리, 앱렛, 드라이브 자동화'
      }
    ],

    /* ---------------------------------------------------------------- 프로젝트 */
    projects: [
      /* ---- 무인경비·CCTV 현장 ---- */
      {
        id: 'p-cctv-a',
        cat: 'field',
        title: '공동주택 A단지 CCTV 구축·감리',
        client: '비공개 고객사 A (공동주택)',
        status: '진행중',
        progress: 72,
        due: '2026-12-19',
        owner: '부장 J',
        people: ['부장 J', '본부장 L', '과장 W'],
        summary: '외부 CCTV 배치와 단지 내 자재 검수·감리 대응. 자재선정승인요청서 018~020, 자재검수요청서 07 접수분 정리 중.',
        tasks: [
          { t: '외부 CCTV 배치도 갱신', done: true },
          { t: '안전교육일지·계약이행보증 제출', done: true },
          { t: '감리단 회의용 자재선정승인요청서 018~020', done: true },
          { t: '자재검수요청서 07 최종 확인', done: false },
          { t: '준공 사진·작업일지 마감', done: false }
        ],
        next: '감리단 회의 자료(자재선정승인 018~020) 최종본 송부',
        tags: ['CCTV', '감리', '자재검수'],
        updated: '2026-12-01'
      },
      {
        id: 'p-water-b',
        cat: 'field',
        title: '공공기관 B 정수장 공종·이전',
        client: '비공개 공공기관 B (정수장)',
        status: '진행중',
        progress: 58,
        due: '2026-12-24',
        owner: '본부장 L',
        people: ['본부장 L', '부장 J'],
        summary: '검측요청서·자승 018 수정본 전달 완료. 자재 승인 서류 검사 미팅 후 공종 이전 일정 조율 중.',
        tasks: [
          { t: '검측요청서 수정본 전달', done: true },
          { t: '자재 승인 서류 검사 미팅', done: true },
          { t: '공종 이전 일정 확정', done: false },
          { t: '이전 전 안전 점검', done: false }
        ],
        next: '공종 이전 일정 확정 후 현장 반장 공유',
        tags: ['정수장', '공종이전', '검측'],
        updated: '2026-11-28'
      },
      {
        id: 'p-cancel',
        cat: 'field',
        title: '주민편익시설 보안 해지 답변서',
        client: '비공개 고객사 C (주민편익시설)',
        status: '진행중',
        progress: 45,
        due: '2026-12-05',
        owner: '대표',
        people: ['대표', '부장 J'],
        summary: '해지 안내에 대한 답변서·신청서 작성, 도장 날인 후 직접 방문 전달. 내용증명 도장도 함께 필요.',
        tasks: [
          { t: '답변서 초안 작성', done: true },
          { t: '신청서 도장 날인', done: false },
          { t: '내용증명 도장 수령', done: false },
          { t: '담당자 방문 전달', done: false }
        ],
        next: '답변서·신청서 출력 후 방문 일정 잡기',
        tags: ['해지', '내용증명'],
        updated: '2026-11-30'
      },
      {
        id: 'p-parkgolf',
        cat: 'field',
        title: '파크골프장 2027 보안경비 견적',
        client: '공공기관 · 시설관리',
        status: '대기',
        progress: 30,
        due: '2026-12-10',
        owner: '부장 J',
        people: ['부장 J', '대표'],
        summary: '2027년 보안경비 용역 견적서·비교견적서 각 1부 회신 요청. 요청은 받았으나 마감일이 명시되지 않음.',
        tasks: [
          { t: '기존 시설 견적서 단가 확인', done: true },
          { t: '2027년 단가표 반영', done: false },
          { t: '비교견적서 작성', done: false },
          { t: '회신 발송', done: false }
        ],
        next: '비교견적서 작성 후 담당자 앞 회신',
        tags: ['견적', '보안경비', '2027'],
        updated: '2026-11-29'
      },
      {
        id: 'p-monthly',
        cat: 'field',
        title: '시설관리 정기 서류 (월 15일 마감)',
        client: '공공기관 · 시설관리',
        status: '예정',
        progress: 20,
        due: '2026-12-15',
        owner: '과장 W',
        people: ['과장 W', '부장 J'],
        summary: '매월 15일 마감 정기 서류. 2026년분 견적서 초안은 드라이브에 있고, 12월분 마감 전 최신 단가 반영 필요.',
        tasks: [
          { t: '2026년분 견적서 초안 확인', done: true },
          { t: '12월분 서류 작성', done: false },
          { t: '15일 마감 제출', done: false }
        ],
        next: '12월분 서류 12/12까지 작성 완료',
        tags: ['정기', '마감', '견적'],
        updated: '2026-11-26'
      },

      /* ---- 입찰·공공·위원회 ---- */
      {
        id: 'p-committee',
        cat: 'bid',
        title: '양산시 지속가능발전위원회 위원 지원',
        client: '공공기관 · 위원회',
        status: '대기',
        progress: 100,
        due: '2026-12-15',
        owner: '대표',
        people: ['대표'],
        summary: '지원서·증빙 접수 완료. 12/15 발표 대기. 개인 자격(학식·경험)으로 지원, 증빙은 자격증·위촉장 사본으로 구성.',
        tasks: [
          { t: '공고문·서식 확인', done: true },
          { t: '지원서 작성·증빙 첨부', done: true },
          { t: '접수 완료', done: true },
          { t: '12/15 발표 확인', done: false }
        ],
        next: '12/15 발표 확인 후 결과 기록',
        tags: ['위원회', '지원', '발표대기'],
        updated: '2026-12-02'
      },
      {
        id: 'p-bids3',
        cat: 'bid',
        title: '공공 통신공사 투찰 3건 결과 대기',
        client: '조달 · 공공기관',
        status: '대기',
        progress: 90,
        due: '2026-12-12',
        owner: '대표',
        people: ['대표', '부장 J'],
        summary: '10월 제출 공공 통신공사 3건 개찰 결과 대기. 낙찰률 개선이 올해 과제.',
        tasks: [
          { t: '3건 투찰 제출', done: true },
          { t: '개찰 결과 모니터링', done: false },
          { t: '낙찰 시 계약 서류 준비', done: false }
        ],
        next: '개찰 결과 확인 후 낙찰·패찰 기록 업데이트',
        tags: ['투찰', '나라장터', '결과대기'],
        updated: '2026-11-30'
      },
      {
        id: 'p-cert',
        cat: 'bid',
        title: '한국전자인증 인증서 갱신',
        client: '인증기관',
        status: '예정',
        progress: 15,
        due: '2026-12-07',
        owner: '과장 W',
        people: ['과장 W', '대표'],
        summary: '12/07 마감. 갱신 결제와 담당자 서명이 남아 있어 마감 전 처리 필요.',
        tasks: [
          { t: '갱신 안내 확인', done: true },
          { t: '결제 진행', done: false },
          { t: '인증서 저장·백업', done: false }
        ],
        next: '12/05까지 갱신 결제 완료',
        tags: ['인증', '갱신', '마감'],
        updated: '2026-12-01'
      },
      {
        id: 'p-license',
        cat: 'bid',
        title: '경비업허가 대표자 변경',
        client: '관할 행정기관',
        status: '진행중',
        progress: 65,
        due: '2026-12-20',
        owner: '대표',
        people: ['대표', '과장 W'],
        summary: '법인 대표자 변경 등기에 이어 경비업허가증 대표자 변경 신청 완료. 허가증 교부 대기.',
        tasks: [
          { t: '법인 대표자 변경 등기', done: true },
          { t: '경비업허가 변경 신청', done: true },
          { t: '허가증 교부 확인', done: false }
        ],
        next: '허가증 교부 확인 후 사본 보관',
        tags: ['허가', '행정', '변경'],
        updated: '2026-11-27'
      },

      /* ---- 케어테크·동명대 창업 ---- */
      {
        id: 'p-buttoncare',
        cat: 'care',
        title: 'ButtonCare · 단추형 GPS 소싱',
        client: '케어테크 R&D',
        status: '진행중',
        progress: 40,
        due: '2026-12-31',
        owner: '대표',
        people: ['대표'],
        summary: '치매 환자용 단추형 4G GPS 트래커. 실시간 위치·지오펜싱·낙상 감지 사양으로 OEM/ODM 문의 1차 발송(주소 오류로 반송). KC 인증 가능한 공급처 재정리가 필요.',
        tasks: [
          { t: '사양서 정리(실시간 위치·지오펜싱)', done: true },
          { t: '해외 공급사 1차 문의', done: true },
          { t: '국내 KC 인증 가능 공급사 리스트업', done: false },
          { t: '샘플 1개 확보·테스트', done: false }
        ],
        next: '국내 인증 대행사 통해 KC 가능 모듈 후보 3곳 확인',
        tags: ['GPS', '치매안전망', '소싱'],
        updated: '2026-11-30'
      },
      {
        id: 'p-silver',
        cat: 'care',
        title: '고독사 케어 플랫폼 MVP',
        client: '케어테크 R&D',
        status: '진행중',
        progress: 35,
        due: '2027-01-31',
        owner: '대표',
        people: ['대표', '교수 L'],
        summary: '독거 어르신 안부 확인·이상 신호 알림 MVP. AI Studio 앱렛 프로토타입(가족·반려견 통합 안전관리)을 화면 설계로 재사용.',
        tasks: [
          { t: '문제 정의·사용자 시나리오', done: true },
          { t: '앱렛 프로토타입 화면', done: true },
          { t: '알림 흐름(무응답 24h)', done: false },
          { t: '시범 대상 기관 협의', done: false }
        ],
        next: '무응답 24시간 알림 흐름도 1장으로 정리',
        tags: ['고독사', 'MVP', '케어'],
        updated: '2026-11-28'
      },
      {
        id: 'p-dongmyung',
        cat: 'care',
        title: '동명대 창업학과 · 성과확산회',
        client: '동명대학교',
        status: '진행중',
        progress: 50,
        due: '2026-12-20',
        owner: '대표',
        people: ['대표', '교수 Y'],
        summary: '토요일 오전 창업학과 수업 병행. 12월 성과확산회 발표 자료와 1년 성과 정리 필요.',
        tasks: [
          { t: '학기 과제 제출', done: true },
          { t: '성과확산회 발표 개요', done: true },
          { t: '발표 슬라이드 제작', done: false },
          { t: '리허설', done: false }
        ],
        next: '발표 슬라이드 10장 구성(문제-실행-성과-다음)',
        tags: ['창업학과', '발표', '성과확산'],
        updated: '2026-12-01'
      },
      {
        id: 'p-rodix',
        cat: 'care',
        title: '로딕스150 사업화',
        client: '제조 · 유통 협업',
        status: '예정',
        progress: 25,
        due: '2027-01-15',
        owner: '대표',
        people: ['대표', '대표 H', '교수 L'],
        summary: '제조·공급·판매 3단 단가 구조 정리 완료. 관계기관·교수진에 사업 자료 발송과 시범 계약 논의가 다음 단계.',
        tasks: [
          { t: '단가 구조 정리', done: true },
          { t: '사업 소개 자료 제작', done: false },
          { t: '관계기관 2곳 자료 발송', done: false },
          { t: '시범 계약 조건 협의', done: false }
        ],
        next: '1장 요약 자료 만들어 발송 준비',
        tags: ['사업화', '단가', '협업'],
        updated: '2026-11-24'
      },
      {
        id: 'p-lecture',
        cat: 'care',
        title: '동명대 AI 특강 · 대표 H 협업',
        client: '동명대학교',
        status: '진행중',
        progress: 80,
        due: '2026-12-02',
        owner: '대표',
        people: ['대표', '대표 H'],
        summary: '12/02 오전 특강. 웰캅 현장 자동화 사례(AI 통화관리·SNS 루틴·드라이브 자동 분류)를 30분 구성.',
        tasks: [
          { t: '사례 3개 선정', done: true },
          { t: '데모 화면 캡처', done: true },
          { t: '특강 진행', done: false },
          { t: '강의 자료 공유', done: false }
        ],
        next: '특강 후 자료 PDF로 정리해 공유',
        tags: ['특강', 'AI', '교육'],
        updated: '2026-12-02'
      },

      /* ---- AI 자동화·SNS ---- */
      {
        id: 'p-sns',
        cat: 'ai',
        title: '인스타·페이스북 매일 트렌드 게시',
        client: '웰캅 SNS',
        status: '진행중',
        progress: 60,
        due: '상시',
        owner: '인절미',
        people: ['인절미', '대표'],
        summary: '팔로워 1만 명까지 상품 홍보 없이 매일 트렌드 콘텐츠. 20:15 준비 → 20:30 게시. 현재 약 1,840명.',
        tasks: [
          { t: '게시 루틴·시간대 확정', done: true },
          { t: '릴스 이미지 템플릿 4종', done: true },
          { t: '매일 게시 자동화', done: true },
          { t: '팔로워 1만 도달', done: false }
        ],
        next: '이번 주 저장률 높은 주제 3개 실험',
        tags: ['Instagram', 'Facebook', '트렌드'],
        updated: '2026-12-02'
      },
      {
        id: 'p-call-ai',
        cat: 'ai',
        title: 'AI 고객통화관리 파이프라인',
        client: '웰캅 내부',
        status: '진행중',
        progress: 55,
        due: '2026-12-31',
        owner: '대표',
        people: ['대표', '대표 H'],
        summary: '통화 녹음 → 전사 → AI 요약·분류 → 시트 적재. 상담 누락과 재통화를 줄이는 것이 목표.',
        tasks: [
          { t: '파이프라인 설계', done: true },
          { t: '전사·요약 프롬프트 정리', done: true },
          { t: '시트 자동 적재', done: false },
          { t: '직원 2명 시범 사용', done: false }
        ],
        next: '시트 적재 스크립트 1회 완주 테스트',
        tags: ['통화', '전사', '시트'],
        updated: '2026-11-29'
      },
      {
        id: 'p-applets',
        cat: 'ai',
        title: 'AI Studio 앱렛 모음',
        client: '웰캅 내부',
        status: '진행중',
        progress: 65,
        due: '상시',
        owner: '대표',
        people: ['대표'],
        summary: '견적서·공문·현장 보고를 앱렛으로 만들어 반복 작성 시간을 줄임. 최근 견적서·공문 14건 정리.',
        tasks: [
          { t: '견적서 앱렛', done: true },
          { t: '공문 앱렛', done: true },
          { t: '현장 일지 앱렛', done: false },
          { t: '앱렛 목록 문서화', done: false }
        ],
        next: '현장 일지 앱렛 입력 항목 확정',
        tags: ['AI Studio', '앱렛', '자동화'],
        updated: '2026-11-27'
      },
      {
        id: 'p-drive',
        cat: 'ai',
        title: '구글 드라이브 "피클" 자동 분류',
        client: '웰캅 내부',
        status: '진행중',
        progress: 70,
        due: '상시',
        owner: '인절미',
        people: ['인절미'],
        summary: '최상위 피클 폴더 아래 01_지원서·서류 / 02_SNS·이미지 / 03_업무·자료 규칙으로 자동 저장. 노트북 백업 중복 정리도 병행.',
        tasks: [
          { t: '폴더 규칙 수립', done: true },
          { t: '자동 저장 경로 연결', done: true },
          { t: '중복 검토 13건 정리', done: false },
          { t: '휴지통 145건 최종 확인', done: false }
        ],
        next: '"중복 검토" 폴더 13건 검토 후 정리',
        tags: ['Drive', '분류', '백업'],
        updated: '2026-12-02'
      },
      {
        id: 'p-brandbook',
        cat: 'ai',
        title: '웰캅 브랜드북 정리',
        client: '웰캅 내부',
        status: '완료',
        progress: 100,
        due: '2026-11-16',
        owner: '대표',
        people: ['대표'],
        summary: '브랜드북 HTML·로고 PDF 기준 정리, 동일 사본 중복 제거. 핵심 카피 "사장님의 시작부터 운영까지, 안심을 잇다."',
        tasks: [
          { t: '브랜드북·로고 확인', done: true },
          { t: '중복 사본 정리', done: true },
          { t: 'SNS 템플릿 반영', done: true }
        ],
        next: '—',
        tags: ['브랜드', '디자인'],
        updated: '2026-11-16'
      }
    ],

    /* ---------------------------------------------------------------- 매일 09:00 전체 회의 · 브리핑 */
    /* 발표자 피클(인절미). 금액·계좌·연락처·고객사 실명은 넣지 않습니다. */
    briefing: {
      time: '09:00',
      presenter: '피클',
      presenterRole: 'AI 비서 인절미',
      title: '매일 오전 9:00 전체 회의 및 브리핑',
      date: '2026-12-03',
      round: '2026-12-03 (목) 오전 9:00',
      headline: '오늘은 입찰 2건 검토와 12/07 인증서 갱신이 핵심입니다.',
      items: [
        {
          id: 'bid', emoji: '🎯', title: '입찰 · 미르입찰',
          headline: '오늘 마감·개찰 0건 · 사천시·함양군 2건 상세 확인',
          points: [
            '사천시 정보통신시설장비 통합유지보수 — 12/09 10:00 제출 마감',
            '함양군 정보통신장비 통합 유지보수(긴급) — 12/08 10:01 마감',
            '두 건 모두 경남 제한 · 정보통신공사업＋소프트웨어사업자 동시 등록 여부 확인 필요',
            '직접생산확인 요구 없음 — 만료 증명서와 무관하게 참가 가능'
          ],
          go: 'bidroom', goLabel: '입찰 참여 관리실'
        },
        {
          id: 'field', emoji: '📅', title: '현장 · 오늘 일정',
          headline: '오후 2시 교수 미팅 · 공공기관 B 정수장 일정 회신',
          points: [
            '오후 14:00 교수 미팅 (렌즈 0.9 · 로딕스 150 관련)',
            '공공기관 B 정수장 10·11월 작업 일정·회의 일정 안내 회신',
            '진행 중 현장 3건 진행률 점검 — 공사일정 사이트가 최신',
            '저녁 20:30 개인 일정'
          ],
          go: 'week', goLabel: '이번 주 타임라인'
        },
        {
          id: 'renewal', emoji: '⚖️', title: '법인 갱신',
          headline: '한국전자인증 인증서 갱신 D-4 · 경찰서 정기 서류',
          points: [
            '공동인증서 갱신 12/07 마감 — 결제 먼저',
            '경찰서 생활안전계 정기 서류 3건 주기 관리',
            '시설관리 정기 서류 12/15 마감',
            '직접생산확인증명서 갱신은 별도 진행'
          ],
          go: 'renewal', goLabel: '법인 갱신 관리'
        },
        {
          id: 'sns', emoji: '📣', title: 'SNS · 자동화',
          headline: '20:15 트렌드 콘텐츠 준비 → 20:30 게시',
          points: [
            '매일 트렌드 1편 — 팔로워 1만 목표, 상품 홍보 없이',
            '아침 브리핑 06:50 · 입찰 스캔 07:30 정상 가동',
            '6시간 하트비트 — 급한 항목만 알림',
            '드라이브 피클 자동 분류 유지'
          ],
          go: 'automations', goLabel: '자동화 파이프라인'
        }
      ],
      actions: [
        '사천·함양 공고문 원문으로 업종 동시등록 요건 확인',
        '공공기관 B 정수장 10·11월 작업·회의 일정 회신',
        '한국전자인증 인증서 갱신 12/07 전 결제'
      ]
    },

    /* ---------------------------------------------------------------- GPT 프로젝트
       ChatGPT에서 실제 운영 중인 프로젝트 이름만 영역별로 정리 (금액·계정·연락처 없음) */
    gptProjects: {
      updated: '2026-12-03',
      source: 'ChatGPT 프로젝트 목록',
      groups: [
        { id: 'g-dmu', emoji: '🎓', title: '동명대 · 창업 · R&D', items: [
          '권영철교수님 사업노하우', '유선아교수님_동명대', '이동규교수님_동명대', '동명대/동명대학교',
          '립스추진전략준비', '벤츠기업준비', '셀프상권분석', '고객.시장 정의', '한국재해예방안전원', '부산 남구 까마귀 퇴치' ] },
        { id: 'g-site', emoji: '🛠️', title: '공사 · 현장 · 공무', items: [
          '정보통신공사유지보수', '진주시노후정수장', '원호영과장 업무일지', '공무업무', '도면',
          '경찰서 생활안전과 경비업', '경비업체 지도점검', '관공서_매달보내는서류', '산업안전보건법' ] },
        { id: 'g-sales', emoji: '📈', title: '영업 · 입찰 · 마케팅 · 몰', items: [
          '전략영업,기획', '영업진행', '낙찰', '웰캅CCTV몰', '웰캅홈페이지', '웰캅블로그', 'sns콘텐츠',
          '신규고객 공사일정안내 및 해피콜 문자', '해지고객', '연체고객', '소독방역', 'CCTV', '수출' ] },
        { id: 'g-quote', emoji: '📋', title: '견적 · 발주 · 단가 · 경영', items: [
          '발주서 5종(통합·정보시스템·소독방역·CCTV·무인경비)',
          '견적서 13종(산업용청소기·아파트CCTV·정수기·통신3사·에어컨케어·철거·인테리어·웰캅정보통신·근태/식수·건물위생·소독방역·CCTV·무인경비)',
          '출장비/자재비 통합단가표', '경리부업무', '웰캅 사규_정관', '협약' ] },
        { id: 'g-legal', emoji: '⚖️', title: '법무 · 채권 · 민원', items: [
          '변호사_웰캅', '압류_차압', '지급명령신청서', '내용증명 4종(고객용·세콤/캡스 해약통보 등)', '국민신문고' ] },
        { id: 'g-ai', emoji: '🤖', title: 'AI 스터디 · 개인', items: [
          '오타니_만다라트계획', '피제이컴퍼니', '업무회의록녹음', 'ai스터디회의록녹음', '고객응대녹음파일', '사회복지학' ] }
      ]
    },

    /* ---------------------------------------------------------------- 2027 만다라트
       9×9 = 81칸 구조. 가운데 칸이 최종 목표, 중앙 블록 주변이 8대 핵심 목표,
       바깥 8블록의 가운데가 핵심 목표, 둘레 8칸이 세부 실행입니다. */
    mandala: {
      center: '박재필 2027년',
      year: 2027,
      updated: '2026-12-03',
      goals: [
        { id: 'newbiz', emoji: '🚀', title: '신사업발굴', cells: [
          '로딕스 150', '정보통신유지보수용역', 'CCTV소프트웨어', '인테리어사업 홈페이지개설',
          '노인헬스케어', 'CCTV몰', 'B2B 확대', 'SNS\n웰캅홈페이지광고' ] },
        { id: 'word', emoji: '📖', title: '성경 말씀', cells: [
          '선교헌금 최고', '성경 매일 필사', '전도 한 달 2명', '성경책 매일 한 구절 읽기',
          '하루 3번 기도', '찬송 듣기', '십계명', '교구활동 주 1회 이상 관심 가지기' ] },
        { id: 'ax', emoji: '⚙️', title: 'AX자동화', cells: [
          '공무업무', '대금청구서·용역완료계·안전진단서비스·4대 사회보험료 완납증명서', '웰캅 갱신업무',
          '경찰서 생활안전계 서류(매달 순회지도점검·직무교육 / 3개월 경찰보고·확인전화 / 연 1회 지방청 보고)',
          '견적서', '', '', '' ] },
        { id: 'sales', emoji: '📈', title: '웰캅 매출 200%', cells: [
          '키맨 발굴', '', '', '', '', '', '', '' ] },
        { id: 'meet', emoji: '🤝', title: '모임', cells: [
          '골프향이랑 한 달 한 번 이상 가기', '아버님·어머님 댁에 한 달에 한 번 찾아 뵙기',
          '가족 안부인사 한 달에 4명 이상 전화 또는 메시지 보내기', '처남댁 보기', '', '', '', '' ] },
        { id: 'health', emoji: '💪', title: '건강', cells: [
          '술 끊기', '헬스 주 2회 이상', '저녁 과식 절대 금지', '매일 손뼉 치며 크게 1분 웃기',
          '등산 월 1회', '런닝 주 2회 이상', '영양제 매일 먹기', '아침 토마토 올리브 2' ] },
        { id: 'study', emoji: '🎓', title: '강의 스터디', cells: [
          '기획서 작성 한 달에 한 번', 'AI 콘텐츠 동영상 매일 한 편 만들기', '강의 콘텐츠 공부',
          'AX 활용 매일 1시간 이상', 'AI 활용 매일 1시간 이상', '말하는 법 연습 매일 1시간',
          '책 하루 한 장이라도 읽기', '' ] },
        { id: 'hobby', emoji: '🎷', title: '자기계발·취미', cells: [
          '색소폰 연습 매일 1시간', '바이올린 연습 매일 1시간', '', '', '', '', '', '' ] }
      ]
    },

    /* ---------------------------------------------------------------- 🧹 RODIX 150 사업실 */
    /* 공개 화면이므로 계좌·개인 연락처·직원 실명은 넣지 않는다. 대표번호 1661-4112만 표기. */
    rodix: {
      headline: '10명이 3시간 하던 서면 1번가 청소를, 3명이 1시간에',
      lead: '인력·시간·비용을 함께 줄이는 보행식 진공 청소기 — 관공서·아파트·공장 사전예약',
      price: '528만 원',
      priceNote: 'VAT 포함 · 사전예약제',
      tel: '1661-4112',
      telLabel: '웰캅 대표번호',
      marketNo: '26483570',
      maker: '(주)디보슨 · 한국',
      badge: '사전예약 진행 중',
      scenario: {
        place: '부산진구 서면 1번가',
        before: {
          label: '기존 · 빗자루와 쓰레받기',
          people: '10명', hours: '3시간', manHours: '30인시',
          points: ['10명이 허리를 굽혀 3시간', '먼지 비산 · 민원 · 허리 부담', '차량 통행 구간 안전 관리 필요']
        },
        after: {
          label: 'RODIX 150 · 보행 흡입',
          people: '3명', hours: '1시간', manHours: '3인시',
          points: ['3대에 3명(3~5명)이 1시간', '연속 흡입 — 먼지 비산 억제', '같은 인원으로 하루 세 배 구역']
        },
        saving: { time: '1/3', people: '1/3', manHours: '1/10' }
      },
      cost: {
        note: '시간당 인건비 15,000원 가정 · 사회보험·간접비 제외 (계산 예시)',
        perRun: '405,000원',
        yearly1: '21,060,000원',
        payback: '약 13회 · 3개월'
      },
      specs: [
        { k: '수거함 용량', v: '150 L' },
        { k: '장비 중량', v: '73 kg' },
        { k: '최대 흡입 유량', v: '1,900 ㎥/h' },
        { k: '작업 소음', v: '70 dB 이하' },
        { k: '작업·충전', v: '3.5시간 · 3~5시간' },
        { k: '소비 전력', v: '340 W' },
        { k: '외형 치수', v: '550 × 880 × 1,080 mm' },
        { k: '인증', v: 'R-R-DVH-RODIX150' }
      ],
      compare: [
        { k: '가격', glutton: '대당 3,300만~4,000만 원', rodix: '528만 원 (VAT 포함)' },
        { k: '중량', glutton: '약 500 kg', rodix: '73 kg' },
        { k: '도입 효과', glutton: '예산 1대 값', rodix: '같은 예산으로 6대 이상' },
        { k: '이동성', glutton: '별도 장비·인원 필요', rodix: '1인 보행 · 엘리베이터·좁은 골목 가능' },
        { k: 'A/S', glutton: '해외 제조사·수입사 경유', rodix: '국산 제조사 직통' },
        { k: '구매 절차', glutton: '수입품 견적·통관', rodix: '나라장터 26483570' }
      ],
      compareNote: '글루통 가격·중량은 언론 보도와 지자체 시연 사례 기준입니다. 실제 견적은 발주처·옵션에 따라 달라집니다.',
      questions: [
        { q: '무겁지 않나요?', a: '73kg. 바퀴·브레이크·이동 손잡이 기본, 폭 55cm로 엘리베이터 탑재 가능.' },
        { q: '소음은?', a: '70dB 이하. 아파트 새벽 작업은 관리사무소와 시간대 협의.' },
        { q: '3시간이면 충분한가요?', a: '1회 충전 3.5시간 작업. 넓은 구역은 예비 배터리·교대 충전으로 운용.' },
        { q: '관공서 예산으로 살 수 있나요?', a: '나라장터 물품식별번호 26483570으로 구매 절차 진행.' }
      ],
      youtube: {
        title: '10명이 3시간 vs 3명이 1시간 — 서면 1번가 청소, 직접 해봤습니다',
        format: '가로 본편 2분 30초 + 세로 쇼츠 3편 파생',
        tone: '과장 없는 실증 다큐',
        place: '부산진구 서면 1번가 (보행로·차도 연석·가로수 아래)',
        scenes: [
          { no: 1, time: '0:00~0:15', title: '도입', line: '이 거리, 10명이 3시간 걸릴까요. 3명이 1시간이면 끝날까요.', point: '거리 전경 + 질문 자막' },
          { no: 2, time: '0:15~0:30', title: '문제', line: '지금은 10명이 3시간, 30인시입니다.', point: '빗자루질·먼지 비산 클로즈업' },
          { no: 3, time: '0:30~0:55', title: '기존 타임랩스', line: '오전 8시 시작, 11시 종료. 세 시간.', point: '시작·종료 시계 화면' },
          { no: 4, time: '0:55~1:10', title: '장비 등장', line: 'RODIX 150, 73kg, 150리터.', point: '수거함·흡입 손잡이' },
          { no: 5, time: '1:10~1:40', title: '시연', line: '연석 아래, 가로수 밑까지 보행하며 흡입합니다.', point: '흡입구 클로즈업 3컷' },
          { no: 6, time: '1:40~2:00', title: '스플릿 비교', line: '10명 3시간, 3명 1시간. 30인시에서 3인시로.', point: '좌우 구도 미리 맞춰 촬영' },
          { no: 7, time: '2:00~2:20', title: '결과', line: '같은 구간, 같은 양. 수거함을 비워 봤습니다.', point: '수거물 계량 · 작업자 인터뷰' },
          { no: 8, time: '2:20~2:35', title: '차별화', line: '예산 1대 값이면 6대 이상. 아파트 엘리베이터도, 좁은 골목도.', point: '글루통 대비 그래픽' },
          { no: 9, time: '2:35~2:50', title: '엔딩 CTA', line: '사전예약 528만 원 VAT 포함. 시연 신청은 웰캅 1661-4112.', point: '가격·사전예약·번호 3요소' },
          { no: 10, time: '2:50~2:55', title: '엔드카드', line: '우리 동네 청소, 바꿔 볼까요.', point: '로고 · 구독 안내' }
        ],
        shorts: [
          { name: 'A. 비교', length: '45초', hook: '10명 3시간 vs 3명 1시간' },
          { name: 'B. 흡입', length: '20초', hook: '연석 아래 낙엽, 빗자루로 긁지 마세요' },
          { name: 'C. 무게·가격', length: '25초', hook: '수입 장비 1대 값이면 6대' }
        ],
        checklist: [
          '동일 구간·동일 시간대 비교인지 확인',
          '시작·종료 시계 화면 기록',
          '타임랩스 배속 표기(예: 8배속)',
          '수거물 무게·부피 실측',
          '작업자 인터뷰 1인 이상',
          '안전 조끼·교통 통제 인력 화면 확인',
          '숫자 자막 3종(528만 원·73kg·26483570)',
          '대표번호 1661-4112 엔딩 노출',
          '계좌·개인 연락처·직원 실명 미노출',
          '썸네일 문구에 비교 숫자 포함'
        ]
      },
      roadmap: [
        { q: 'Q1', period: '1~3월', goal: '시연 영상 자산 확보 · 사전예약 시작', content: '서면 1번가 본편 + 지자체 시연 영상 1~2편', action: '아파트·공장 SNS 사전예약, 나라장터 등록 확인, 시연 응대 가동' },
        { q: 'Q2', period: '4~6월', goal: '관공서 구매 사이클 진입', content: '봄철 꽃가루·황사 비교 영상, 유지관리 콘텐츠', action: '나라장터 관공서 집중, 청소행정 부서 방문·시연' },
        { q: 'Q3', period: '7~9월', goal: '여름철 레퍼런스 확대', content: '장마·태풍 후 낙엽·토사 수거 영상', action: '공단·아파트 여름 환경정비 제안, 시범 운용 1~2개월' },
        { q: 'Q4', period: '10~12월', goal: '내년도 예산 반영', content: '가을 낙엽 집중 시연, 도입 사례 인터뷰', action: '지자체 본예산 편성 대응, 아파트 관리 예산·유지보수 제안' }
      ],
      kpi: [
        { k: '시연 건수', v: '분기 6건 이상' },
        { k: '계약 전환', v: '시연 대비 30% 이상' },
        { k: '영상 조회', v: '본편 3만 · 쇼츠 1만' },
        { k: '문의 유입', v: '월 10건 이상' }
      ],
      doc: '피클/03_업무·자료 · RODIX150_2027_마케팅기획안.pdf'
    },

    /* ---------------------------------------------------------------- 이번 주 (요일 기준, 매주 반복) */
    week: {
      /* dow: 0=월 … 6=일 */
      items: [
        { dow: 0, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 0, time: '09:00', title: '재무·구독 점검 (카드 결제 내역)', tag: '자동화', cat: 'ai' },
        { dow: 0, time: '14:00', title: '주간 AI 스터디 · 대표 H', tag: '협업', cat: 'care' },
        { dow: 0, time: '18:00', title: '주간 업무 정리 · 지시함 비우기', tag: '운영', cat: 'field' },
        { dow: 1, time: '07:30', title: '입찰·공고 스캔', tag: '자동화', cat: 'bid' },
        { dow: 1, time: '10:00', title: '현장 서류 확인 (감리·자재)', tag: '현장', cat: 'field' },
        { dow: 1, time: '20:15', title: '트렌드 콘텐츠 준비 → 20:30 게시', tag: 'SNS', cat: 'ai' },
        { dow: 2, time: '07:30', title: '매일 기도 · 묵상', tag: '개인', cat: 'care' },
        { dow: 2, time: '09:00', title: '동명대 AI 특강', tag: '강의', cat: 'care' },
        { dow: 2, time: '11:00', title: '도매 미팅 · 웰캅 사무실', tag: '미팅', cat: 'care' },
        { dow: 2, time: '16:00', title: '입찰 결과 확인 · 인증 갱신', tag: '입찰', cat: 'bid' },
        { dow: 2, time: '20:15', title: '트렌드 콘텐츠 준비 → 20:30 게시', tag: 'SNS', cat: 'ai' },
        { dow: 3, time: '08:00', title: '현장·캘린더 브리핑', tag: '자동화', cat: 'field' },
        { dow: 3, time: '10:00', title: '시설 점검 회차 · 파크골프장', tag: '현장', cat: 'field' },
        { dow: 3, time: '20:15', title: '트렌드 콘텐츠 준비 → 20:30 게시', tag: 'SNS', cat: 'ai' },
        { dow: 4, time: '09:00', title: '감리 자재 서류 마감 확인', tag: '현장', cat: 'field' },
        { dow: 4, time: '19:30', title: '성경공부', tag: '개인', cat: 'care' },
        { dow: 4, time: '20:15', title: '트렌드 콘텐츠 준비 → 20:30 게시', tag: 'SNS', cat: 'ai' },
        { dow: 5, time: '09:00', title: '동명대 창업학과 수업', tag: '학교', cat: 'care' },
        { dow: 5, time: '11:00', title: 'ButtonCare 공급사 리스트 정리', tag: '케어테크', cat: 'care' },
        { dow: 5, time: '20:15', title: '트렌드 콘텐츠 준비 → 20:30 게시', tag: 'SNS', cat: 'ai' },
        { dow: 6, time: '08:00', title: '주일 예배', tag: '개인', cat: 'care' },
        { dow: 6, time: '15:00', title: '주간 회고 · 다음 주 3가지', tag: '운영', cat: 'field' },
        { dow: 1, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 2, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 3, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 4, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 5, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' },
        { dow: 6, time: '09:00', title: '전체 회의 · 브리핑 (발표자: 피클)', tag: '회의', cat: 'field' }
      ],
      deadlines: [
        { date: '2026-12-05', title: '주민편익시설 해지 답변서 전달', cat: 'field' },
        { date: '2026-12-07', title: '한국전자인증 인증서 갱신 마감', cat: 'bid' },
        { date: '2026-12-15', title: '시설관리 정기 서류 마감 · 위원회 발표', cat: 'bid' }
      ]
    },

    /* ---------------------------------------------------------------- 자동화 파이프라인 */
    automations: [
      {
        id: 'a-trend',
        name: '매일 트렌드 콘텐츠 게시',
        emoji: '📣',
        schedule: { kind: 'daily', hour: 20, minute: 15, label: '매일 20:15 준비 · 20:30 게시' },
        status: '가동',
        owner: '트렌드SNS봇',
        desc: '인기 검색어·릴스 트렌드 1회 확인 → 저장·공유하기 좋은 주제로 9:16 이미지 1~4장 + 캡션 작성.',
        metric: '연속 게시 7일',
        outputs: [
          { label: '12/01 게시분', detail: '겨울 아침 루틴 · 9:16 이미지 3장 · 저장 42' },
          { label: '11/30 게시분', detail: '연말 정리 미니멀 · 9:16 이미지 2장 · 저장 31' },
          { label: '11/29 게시분', detail: '주말 골프 에티켓 · 9:16 이미지 4장 · 저장 57' }
        ],
        link: '인스타그램 · 페이스북 (링크는 게시 완료 보고에 첨부)'
      },
      {
        id: 'a-brief',
        name: '아침 브리핑',
        emoji: '🌅',
        schedule: { kind: 'daily', hour: 6, minute: 50, label: '매일 06:50' },
        status: '가동',
        owner: '아침브리핑봇',
        desc: '밤사이 메일·일정·드라이브 변화와 오늘 할 일 3가지를 한 장으로 정리.',
        metric: '오늘 06:50 완료',
        outputs: [
          { label: '오늘 브리핑', detail: '특강 09:00 · 도매 미팅 11:00 · 인증 갱신 12/07' },
          { label: '어제 브리핑', detail: '위원회 접수 완료 · 트렌드 게시 정상' }
        ],
        link: '앱 대화 기록'
      },
      {
        id: 'a-bid',
        name: '입찰·공고 스캔',
        emoji: '🏛️',
        schedule: { kind: 'daily', hour: 7, minute: 30, label: '매일 07:30' },
        status: '가동',
        owner: '입찰·공고봇',
        desc: '나라장터·공공기관 공고 중 통신·경비·CCTV 키워드 신규 건과 마감 임박 건 추출.',
        metric: '신규 2건 · 마감임박 1건',
        outputs: [
          { label: '신규 공고', detail: '통신공사 1건 · 시설경비 1건 (검토 필요)' },
          { label: '마감 임박', detail: '인증 갱신 12/07 · 정기 서류 12/15' }
        ],
        link: '나라장터'
      },
      {
        id: 'a-heart',
        name: '6시간 하트비트 점검',
        emoji: '💓',
        schedule: { kind: 'interval', hours: 6, label: '6시간마다' },
        status: '가동',
        owner: '하트비트봇',
        desc: '진행 프로젝트의 마감·미회신 항목을 조용히 점검하고, 급한 것만 알림.',
        metric: '마지막 점검 4시간 전',
        outputs: [
          { label: '점검 결과', detail: '급한 항목 0건 · 대기 3건 유지' }
        ],
        link: '하트비트 기록'
      },
      {
        id: 'a-drive',
        name: '드라이브 피클 자동 분류',
        emoji: '📁',
        schedule: { kind: 'always', label: '상시 (파일 생성 시)' },
        status: '가동',
        owner: '드라이브·피클봇',
        desc: '생성 파일을 01_지원서·서류 / 02_SNS·이미지 / 03_업무·자료 규칙으로 자동 저장.',
        metric: '오늘 4건 저장',
        outputs: [
          { label: '오늘', detail: '위원회 지원서 · 트렌드 이미지 4장 · 현황판 백업' },
          { label: '이번 주', detail: '현장 사진 12건 · 감리 서류 3건' }
        ],
        link: 'Google Drive · 피클'
      },
      {
        id: 'a-sec',
        name: '보안·인증 점검',
        emoji: '🔐',
        schedule: { kind: 'daily', hour: 6, minute: 30, label: '매일 06:30' },
        status: '점검',
        owner: '보안·인증봇',
        desc: '인증서 만료·비밀번호 재설정·새 로그인 알림을 확인하고 필요한 조치를 정리.',
        metric: '인증서 12/07 만료',
        outputs: [
          { label: '확인 필요', detail: '한국전자인증 갱신 12/07 · SNS 로그인 알림 2건' }
        ],
        link: '보안 점검 기록'
      }
    ],

    /* ---------------------------------------------------------------- 미니봇 10종 */
    bots: [
      {
        id: 'b-jeolmi', name: '인절미봇', emoji: '🐹', avatar: './assets/secretary-avatar.png', zone: 'ceo', color: '#f3c26b',
        role: '대표실 상주 비서', schedule: { kind: 'always', label: '상시' }, status: '활짝',
        desc: '대표실에서 모든 봇의 보고를 모으고, 지시를 실행 단위로 쪼갠다. 오늘도 웃으며 대기 중!',
        task: '지시 접수 · 보고 정리'
      },
      {
        id: 'b-brief', name: '아침브리핑봇', emoji: '🌅', zone: 'ceo', color: '#ffd27f',
        role: '아침 요약', schedule: { kind: 'daily', hour: 6, minute: 50, label: '매일 06:50' }, status: '대기',
        desc: '밤사이 변화와 오늘 일정·할 일 3가지를 한 장으로 정리한다.',
        task: '브리핑 카드 작성'
      },
      {
        id: 'b-trend', name: '트렌드SNS봇', emoji: '📣', zone: 'sns', color: '#e0645a',
        role: 'SNS 콘텐츠', schedule: { kind: 'daily', hour: 20, minute: 15, label: '매일 20:15' }, status: '준비',
        desc: '트렌드 확인 → 이미지·캡션 작성 → 20:30 게시 → 결과 기록.',
        task: '이미지 4장 렌더링'
      },
      {
        id: 'b-heart', name: '하트비트봇', emoji: '💓', zone: 'control', color: '#7ee0b8',
        role: '현장 상태 점검', schedule: { kind: 'interval', hours: 6, label: '6시간마다' }, status: '순찰',
        desc: '관제실에서 현장·마감·미회신 항목을 6시간마다 조용히 확인한다.',
        task: '마감 임박 스캔'
      },
      {
        id: 'b-field', name: '현장·캘린더봇', emoji: '🛠️', zone: 'gongsa', color: '#68c2e8',
        role: '현장·일정', schedule: { kind: 'daily', hour: 8, minute: 0, label: '매일 08:00' }, status: '가동',
        desc: '오늘 현장 일정과 인력 배치, 필요한 서류를 아침에 붙여 준다.',
        task: '오늘 현장 2건 확인'
      },
      {
        id: 'b-bid', name: '입찰·공고봇', emoji: '🏛️', zone: 'bid', color: '#d9b26a',
        role: '입찰 감시', schedule: { kind: 'daily', hour: 7, minute: 30, label: '매일 07:30' }, status: '가동',
        desc: '신규 공고·마감 임박·개찰 결과를 정리해 전략실 게시판에 올린다.',
        task: '개찰 결과 확인'
      },
      {
        id: 'b-drive', name: '드라이브·피클봇', emoji: '📁', zone: 'aihub', color: '#8fb7ff',
        role: '파일·보관함', schedule: { kind: 'always', label: '상시' }, status: '가동',
        desc: '새 파일을 규칙 폴더로 옮기고 중복·백업 상태를 관리한다.',
        task: '중복 검토 13건 스캔'
      },
      {
        id: 'b-care', name: '케어테크R&D봇', emoji: '🧩', zone: 'care', color: '#a7e3a0',
        role: '케어테크 리서치', schedule: { kind: 'weekly', weekday: 6, hour: 9, minute: 0, label: '매주 토 09:00' }, status: '대기',
        desc: 'GPS·센서 공급사, 인증 요건, 경쟁 서비스를 조사해 R&D실에 쌓는다.',
        task: 'KC 인증 요건 정리'
      },
      {
        id: 'b-money', name: '재무·구독봇', emoji: '💳', zone: 'bid', color: '#f0a35e',
        role: '구독·비용', schedule: { kind: 'weekly', weekday: 1, hour: 9, minute: 0, label: '매주 월 09:00' }, status: '대기',
        desc: '구독 결제·미수금·카드 내역을 보고 방치된 서비스를 표시한다.',
        task: '구독 11건 점검'
      },
      {
        id: 'b-sec', name: '보안·인증봇', emoji: '🔐', zone: 'legal', color: '#c9a7ff',
        role: '보안·인증', schedule: { kind: 'daily', hour: 6, minute: 30, label: '매일 06:30' }, status: '점검',
        desc: '인증서 만료, 새 로그인 알림, 비밀번호 재설정 요청을 확인한다.',
        task: '인증서 만료 D-5 확인'
      }
    ],

    /* ---------------------------------------------------------------- 16개 존 */
    zones: [
      { id: 'ceo', name: '웰캅 대표실', emoji: '🪑', desc: 'L자 책상 · 모니터 3대 · 노트북 2대 · 네온사인', focus: 'ceo' },
      { id: 'control', name: '현장·관제실', emoji: '📹', desc: 'CCTV 모니터월 · 보안관제 · 현장 일정', focus: 'control' },
      { id: 'personal', name: '개인공간', emoji: '🏌️', desc: '묵상 · 골프 퍼팅 매트 · 휴식', focus: 'personal' },
      { id: 'sns', name: 'SNS 스튜디오', emoji: '🎬', desc: '릴스 조명 · 트렌드 보드 · 9:16 촬영', focus: 'sns' },
      { id: 'lounge', name: '티타임 라운지', emoji: '🫖', desc: '12인 원탁 · 회의 소집 · 브리핑', focus: 'lounge' },
      { id: 'school', name: '동명대 창업방', emoji: '🎓', desc: '강의 · 스터디 · 로컬콘텐츠', focus: 'school' },
      { id: 'care', name: '케어테크 R&D실', emoji: '🧩', desc: '치매 GPS · 실버케어 프로토타입', focus: 'care' },
      { id: 'aihub', name: 'AI 자동화 허브', emoji: '⚙️', desc: 'AI Studio · API · 피클 드라이브 보관함', focus: 'aihub' },
      { id: 'bid', name: '입찰·경영 전략실', emoji: '📊', desc: '나라장터 · 재무 · 인증 관리', focus: 'bid' },
      { id: 'bidroom', name: '입찰 참여 관리실', emoji: '🎯', desc: '투찰 상황판 · 개찰 대기 · D-Day · 미르입찰', focus: 'bidroom' },
      { id: 'quote', name: '웰캅견적실', emoji: '📋', desc: '도면 · 견적 입력 · 공식 견적서 출력', focus: 'quote' },
      { id: 'legal', name: '법인 갱신 관리', emoji: '⚖️', desc: '공동인증서 · 직접생산확인 · 경비업허가 · 경찰서 정기 서류 D-Day', focus: 'legal' },
      { id: 'gongsa', name: '웰캅 공사일정', emoji: '📅', desc: '현장 공사 일정표 · 진행 현황 · 공사일정 사이트', focus: 'gongsa' },
      { id: 'gpt', name: 'GPT 프로젝트', emoji: '🧠', desc: 'ChatGPT 운영 프로젝트 6개 영역 · 바로 이어 일하기', focus: 'gpt' },
      { id: 'brief', name: '아침 9시 브리핑', emoji: '🗓️', desc: '매일 09:00 전체 회의 · 발표자 피클', focus: 'brief' },
      { id: 'mandala', name: '2027 만다라트', emoji: '🎯', desc: '9×9 81칸 · 박재필 2027년 · 직접 고쳐 저장', focus: 'mandala' },
      { id: 'rodix', name: 'RODIX 150 사업실', emoji: '🧹', desc: '보행식 진공 청소기 · 서면 1번가 비교 실증 · 사전예약 · 유튜브 1편', focus: 'rodix' }
    ],

    /* ---------------------------------------------------------------- 방명록 씨앗 */
    guestbook: [
      { name: '교수 Y', mark: 'Y', text: '대표님, 성과확산회 발표 순서 확정됐습니다. 12월에 뵙겠습니다.', date: '2026-12-01', mood: '🎓' },
      { name: '대표 H', mark: 'H', text: '다음 주 AI 스터디는 통화관리 파이프라인 데모로 하시죠. 기대됩니다!', date: '2026-11-29', mood: '🤝' },
      { name: '부장 J', mark: 'J', text: '감리단 자재선정승인요청서 018~020 최종본 보냈습니다. 확인 부탁드립니다.', date: '2026-11-28', mood: '🛠️' },
      { name: '인절미', mark: '😊', text: '오늘 20:15 트렌드 콘텐츠 준비 완료했습니다. 이번 주는 저장률 좋은 주제로 실험해 볼게요. 기분 좋게 고고!', date: '2026-12-02', mood: '😊' }
    ],

    /* ---------------------------------------------------------------- 지시 예시 */
    prompts: [
      '오늘 뭐부터 해야 해?',
      '이번 주 마감 알려줘',
      '입찰 결과 어떻게 됐어?',
      '케어테크 다음 단계는?',
      '자동화 상태 점검해 줘',
      'SNS 이번 주 계획 짜 줘'
    ]
  };

  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.data = data;
})();
