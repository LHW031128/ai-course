// test_logic.js
// 1단계: logic.js의 함수를 검사한다. TESTS.md 1단계 표의 한 줄이 check 하나다.
// 실행: node test_logic.js

const L = require("./logic.js");

let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
  } else {
    failed++;
    console.log(`실패: ${name}`);
    console.log(`  기대: ${e}`);
    console.log(`  실제: ${a}`);
  }
}

const text = (n) => "가".repeat(n);

// checkText
check("checkText 빈 글", L.checkText(""), L.MSG_EMPTY);
check("checkText 공백과 줄바꿈뿐", L.checkText("   \n\t  "), L.MSG_EMPTY);
check("checkText null", L.checkText(null), L.MSG_EMPTY);
check("checkText 199자", L.checkText(text(199)), L.MSG_SHORT);
check("checkText 앞뒤 공백을 빼면 199자", L.checkText("   " + text(199) + "\n\n"), L.MSG_SHORT);
check("checkText 200자", L.checkText(text(200)), "");
check("checkText 20,000자", L.checkText(text(20000)), "");
check("checkText 20,001자", L.checkText(text(20001)), L.MSG_LONG);

// formatCount
check("formatCount 빈 글", L.formatCount(""), "0자");
check("formatCount 1,234자", L.formatCount(text(1234)), "1,234자");
check("formatCount 앞뒤 공백은 세지 않음", L.formatCount("  가나다  "), "3자");

// buildPrompt
const prompt = L.buildPrompt("  공지 본문  ");
check("buildPrompt 3~5개를 시킨다", prompt.includes("3~5개"), true);
check("buildPrompt JSON 형식을 알려 준다", prompt.includes('{"points": ['), true);
check("buildPrompt 날짜·기간을 그대로 쓰게 한다", prompt.includes("날짜, 기간, 대상"), true);
check("buildPrompt 글이 앞뒤 공백 없이 들어간다", prompt.includes('"""\n공지 본문\n"""'), true);

// extractPoints
check("extractPoints JSON 그대로",
  L.extractPoints('{"points": ["가", "나", "다"]}'), ["가", "나", "다"]);
check("extractPoints 코드 블록에 싸인 JSON",
  L.extractPoints('```json\n{"points": ["가", "나", "다", "라"]}\n```'), ["가", "나", "다", "라"]);
check("extractPoints 앞뒤에 다른 말",
  L.extractPoints('요약입니다.\n{"points": ["가", "나", "다"]}\n이상입니다.'), ["가", "나", "다"]);
check("extractPoints 배열만",
  L.extractPoints('["가", "나", "다"]'), ["가", "나", "다"]);
check("extractPoints 앞에 다른 말과 배열",
  L.extractPoints('요약: ["가", "나", "다"]'), ["가", "나", "다"]);
check("extractPoints 번호와 기호를 지움",
  L.extractPoints('{"points": ["1. 가", "- 나", "• 다", "2) 라"]}'), ["가", "나", "다", "라"]);
check("extractPoints 숫자로 시작하는 문장은 그대로",
  L.extractPoints('{"points": ["1.5초 빨라졌다", "2027년 1월 5일부터 신청한다", "-5도까지 내려간다"]}'),
  ["1.5초 빨라졌다", "2027년 1월 5일부터 신청한다", "-5도까지 내려간다"]);
check("extractPoints 빈 항목은 버림",
  L.extractPoints('{"points": ["가", "", "  ", "나", "다"]}'), ["가", "나", "다"]);
check("extractPoints 글자가 아닌 항목은 버림",
  L.extractPoints('{"points": ["가", 3, null, "나", {"t": "x"}, "다"]}'), ["가", "나", "다"]);
check("extractPoints 6개 이상이면 앞의 5개",
  L.extractPoints('{"points": ["1", "2", "3", "4", "5", "6", "7"]}'), ["1", "2", "3", "4", "5"]);
check("extractPoints 2개면 실패",
  L.extractPoints('{"points": ["가", "나"]}'), null);
check("extractPoints 빈 항목을 버리고 2개면 실패",
  L.extractPoints('{"points": ["가", "", "나"]}'), null);
check("extractPoints JSON이 아님",
  L.extractPoints("요약할 수 없습니다"), null);
check("extractPoints points가 없음",
  L.extractPoints('{"summary": ["가", "나", "다"]}'), null);
check("extractPoints 빈 답", L.extractPoints(""), null);
check("extractPoints null", L.extractPoints(null), null);

// readSharedText (6단계: 다른 앱에서 공유로 받은 글)
check("readSharedText 한글",
  L.readSharedText("#text=" + encodeURIComponent("장학금 신청 안내")), "장학금 신청 안내");
check("readSharedText 줄바꿈과 기호",
  L.readSharedText("#text=" + encodeURIComponent("1. 기간: 1월 5일\n2. 대상: 재학생 #공지 + 50%")),
  "1. 기간: 1월 5일\n2. 대상: 재학생 #공지 + 50%");
check("readSharedText 주소 뒤가 없음", L.readSharedText(""), "");
check("readSharedText #text= 뒤가 빔", L.readSharedText("#text="), "");
check("readSharedText 다른 # 주소", L.readSharedText("#top"), "");
check("readSharedText 잘못 인코딩된 주소", L.readSharedText("#text=%E0%A4%A"), "");
check("readSharedText null", L.readSharedText(null), "");

// 요약 기록 (7단계)
check("historyTitle 첫 줄",
  L.historyTitle("  인텔리전트 아이웨어 출시  \n본문입니다."), "인텔리전트 아이웨어 출시");
check("historyTitle 앞의 빈 줄은 건너뜀", L.historyTitle("\n\n  첫 줄\n둘째 줄"), "첫 줄");
check("historyTitle 30자까지", L.historyTitle("가".repeat(30)), "가".repeat(30));
check("historyTitle 31자는 30자와 …", L.historyTitle("가".repeat(31)), "가".repeat(30) + "…");
check("historyTitle 빈 글", L.historyTitle("   "), "(제목 없음)");
check("historyTitle null", L.historyTitle(null), "(제목 없음)");

const t = new Date(2026, 11, 11, 14, 5).getTime();
check("makeHistoryEntry",
  L.makeHistoryEntry("  제목\n본문  ", ["가", "나", "다"], t),
  { id: String(t), time: t, title: "제목", length: 5, points: ["가", "나", "다"] });

const e1 = { id: "1", time: 1, title: "첫째", length: 300, points: ["가", "나", "다"] };
const e2 = { id: "2", time: 2, title: "둘째", length: 400, points: ["라", "마", "바"] };
check("addHistory 새 기록이 맨 위", L.addHistory([e1], e2), [e2, e1]);
check("addHistory 빈 목록", L.addHistory([], e1), [e1]);
const fifty = Array.from({ length: 50 }, (_, i) => ({ ...e1, id: String(i) }));
const added = L.addHistory(fifty, e2);
check("addHistory 50개가 넘으면 가장 오래된 것을 버림",
  [added.length, added[0].id, added[49].id], [50, "2", "48"]);
const kept = [e1];
L.addHistory(kept, e2);
check("addHistory 받은 목록을 고치지 않음", kept, [e1]);
check("removeHistory 그 기록만 지움", L.removeHistory([e2, e1], "2"), [e1]);
check("removeHistory 없는 id", L.removeHistory([e2, e1], "9"), [e2, e1]);

check("parseHistory 저장한 그대로", L.parseHistory(JSON.stringify([e2, e1])), [e2, e1]);
check("parseHistory 없음(null)", L.parseHistory(null), []);
check("parseHistory 깨진 글", L.parseHistory("[{"), []);
check("parseHistory 목록이 아님", L.parseHistory('{"id": "1"}'), []);
check("parseHistory 맞지 않는 기록은 버림",
  L.parseHistory(JSON.stringify([e1, { id: 3 }, null, { ...e2, points: [] }, { ...e2, points: [1, 2, 3] }, e2])),
  [e1, e2]);

check("formatTime", L.formatTime(t), "12월 11일 14:05");
check("formatTime 한 자리 달과 시각", L.formatTime(new Date(2027, 0, 5, 9, 0).getTime()), "1월 5일 09:00");

console.log(`통과 ${passed}개, 실패 ${failed}개`);
process.exit(failed ? 1 : 0);
