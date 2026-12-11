# 긴 글 요약 (15주차 기말고사)

휴대폰으로 긴 공지사항이나 게시글을 붙여넣으면, 실습 서버의 gemma4가 핵심 내용 3~5개로 요약해 주는 모바일 웹이다.

- 휴대폰 주소: https://lhw031128.github.io/ai-course/week15/
- 사용법: 요약할 글을 복사해 입력 칸에 붙여넣고 **요약하기**를 누른다. 보통 10~20초 뒤에 핵심이 번호 목록으로 나온다.

## 문서

| 문서 | 내용 |
|---|---|
| [INTRO.md](INTRO.md) | 프로그램 소개 글 (제출·발표용) |
| [PLAN.md](PLAN.md) | 기획 문서. 불편한 점, 해결 방법, 만들 기능, 동작 규칙, 단계 계획. 코드보다 먼저 썼다 |
| [PROGRESS.md](PROGRESS.md) | 단계별 진행 과정. 단계마다 한 일, 테스트 결과, 고친 것 |
| [TESTS.md](TESTS.md) | 단계별 테스트 내용과 결과 표 |

## 채점 기준별로 볼 곳

| 항목 | 볼 곳 |
|---|---|
| 기획 | `PLAN.md` 1절(불편한 점)과 2절(해결 방법) |
| 기능성 | 휴대폰 주소. 실제 휴대폰에서 요약된 결과는 `TESTS.md` 4단계 표, 휴대폰 크기 화면에서 실제 요약한 결과는 `TESTS.md` 5단계 |
| 절차 | `PROGRESS.md`와 아래 커밋 순서. 기획 → 단계별 테스트 → 구현 순서로 커밋했다 |

## 구성

```
week15/
├── index.html          화면
├── logic.js            입력 검사, 프롬프트, 모델 답 정리
├── relay/
│   ├── worker.js       중계 서버 (Cloudflare Workers)
│   └── wrangler.toml   중계 서버 배포 설정
├── test_logic.js       1단계 테스트
├── test_model.js       2단계, 5단계 테스트
├── samples/            테스트용 예시 글 (직접 지어 쓴 글)
├── INTRO.md            프로그램 소개 글
├── PLAN.md, PROGRESS.md, TESTS.md
└── README.md
```

- 모델은 실습 서버의 gemma4(`https://krchoi.com/gemma4/v1/chat/completions`)만 쓴다.
- 실습 서버가 브라우저에서 오는 요청을 허용하지 않아서(CORS), 페이지는 중계 서버(https://gemma4-relay.lhw031128.workers.dev)를 거쳐 부른다. 중계 서버에는 모델이 없고, gemma4 요청만 실습 서버로 그대로 넘겨 답을 그대로 돌려준다. 이유와 확인 결과는 `PROGRESS.md` 5단계에 있다.

## 테스트 실행

```
node test_logic.js
node test_model.js
```

`test_model.js`를 중계 서버를 거쳐 실행하려면 `API_URL=https://gemma4-relay.lhw031128.workers.dev`를 붙인다.

## 커밋 순서

| 커밋 | 내용 |
|---|---|
| `f7e1bae` | 기획 문서 작성 |
| `0171f9a` | 1단계: 입력 검사와 답 정리 함수, 테스트 |
| `a5c804f` | 2단계: gemma4 요약 테스트 |
| `4390e33` | 3단계: 모바일 화면 |
| `181dcb2`, `c84d91e` | 3단계: 확인하다 찾은 문제(결과가 화면 아래에 생김) 수정 |
| `6725f77` | 4단계: 배포와 확인 |
| `a673ca2` | 기획 문서 다듬기와 스마트폰 1차 확인 |
| `c1541ed`, `a0f3706`, `8aa822e` | 5단계: 중계 서버, 화면 연결, 테스트 결과 |
| (마지막 커밋) | 최종 문서 정리, 스마트폰 2차 확인 |
