// logic.js
// 긴 글 요약의 입력 검사, 프롬프트 만들기, 모델 답 정리.
// 화면(DOM)은 쓰지 않는다. 브라우저에서는 index.html이 <script src="logic.js">로 불러 쓰고,
// Node에서는 test_logic.js, test_model.js가 require로 불러 검사한다.

const MIN_LENGTH = 200;
const MAX_LENGTH = 20000;
const MIN_POINTS = 3;
const MAX_POINTS = 5;

const MSG_EMPTY = "요약할 글을 붙여넣으세요";
const MSG_SHORT = "글이 짧아 요약하지 않습니다. 200자 이상 붙여넣으세요";
const MSG_LONG = "글이 너무 깁니다. 20,000자 이하로 붙여넣으세요";
const MSG_FAIL = "요약하지 못했습니다";

// 요약해도 되는 글이면 "", 아니면 안내 문구를 돌려준다. 길이는 앞뒤 공백을 빼고 센다.
function checkText(text) {
  const t = typeof text === "string" ? text.trim() : "";
  if (t === "") return MSG_EMPTY;
  if (t.length < MIN_LENGTH) return MSG_SHORT;
  if (t.length > MAX_LENGTH) return MSG_LONG;
  return "";
}

// 입력 칸 아래에 보여 줄 글자 수. 1234 -> "1,234자"
function formatCount(text) {
  const t = typeof text === "string" ? text.trim() : "";
  return t.length.toLocaleString("ko-KR") + "자";
}

// gemma4에 보낼 프롬프트
function buildPrompt(text) {
  return [
    "다음 글을 읽고 핵심 내용을 3~5개로 요약해라.",
    "- 내용이 적으면 3개, 많으면 5개까지 쓴다.",
    "- 핵심 하나는 한 문장으로 쓴다.",
    "- 날짜, 기간, 대상, 장소, 금액, 방법처럼 읽는 사람이 해야 할 일과 관련된 정보가 있으면 빠뜨리지 말고 글에 적힌 그대로 쓴다.",
    "- 글에 없는 내용은 쓰지 않는다.",
    '- 다른 말 없이 JSON으로만 답한다. 형식: {"points": ["핵심 1", "핵심 2", "핵심 3"]}',
    "",
    "글:",
    '"""',
    text.trim(),
    '"""',
  ].join("\n");
}

// 모델 답에서 JSON을 꺼낸다 (수업 코드 그대로)
function parseJson(text) {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  try { return JSON.parse(m ? m[1] : text); } catch (e) { return null; }
}

// 핵심 앞의 "1.", "2)", "-", "•" 같은 표시를 지운다. 표시 뒤에 공백이 있을 때만 지운다("1.5초"는 그대로).
function cleanPoint(point) {
  if (typeof point !== "string") return "";
  return point.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, "").trim();
}

// 모델 답을 핵심 목록으로 바꾼다. 3개보다 적거나 꺼낼 수 없으면 null, 6개 이상이면 앞의 5개.
function extractPoints(answer) {
  if (typeof answer !== "string") return null;
  let data = parseJson(answer);
  for (const [open, close] of [["{", "}"], ["[", "]"]]) {   // 앞뒤에 다른 말이 붙은 경우
    if (data !== null) break;
    const start = answer.indexOf(open);
    const end = answer.lastIndexOf(close);
    if (start !== -1 && end > start) data = parseJson(answer.slice(start, end + 1));
  }
  const raw = Array.isArray(data) ? data : (data && data.points);
  if (!Array.isArray(raw)) return null;
  const points = raw.map(cleanPoint).filter((p) => p !== "");
  if (points.length < MIN_POINTS) return null;
  return points.slice(0, MAX_POINTS);
}

// 다른 앱에서 공유로 받은 글: 주소의 "#text=..." 부분에서 글을 꺼낸다 (6단계).
// "#text="로 시작하지 않거나 글을 꺼낼 수 없으면 "".
function readSharedText(hash) {
  if (typeof hash !== "string" || !hash.startsWith("#text=")) return "";
  try {
    return decodeURIComponent(hash.slice("#text=".length));
  } catch (e) {          // 잘못 인코딩된 주소
    return "";
  }
}

// ---- 요약 기록 (7단계) ----
// 기록 하나: { id, time(밀리초), title, length(글자 수), points(핵심 목록) }. 원래 글은 저장하지 않는다.

const MAX_HISTORY = 50;
const TITLE_LENGTH = 30;
const NO_TITLE = "(제목 없음)";

// 기록의 제목: 글의 첫 줄. 30자가 넘으면 30자까지 쓰고 "…"를 붙인다.
function historyTitle(text) {
  const first = (typeof text === "string" ? text : "").trim().split("\n")[0].trim();
  if (first === "") return NO_TITLE;
  return first.length > TITLE_LENGTH ? first.slice(0, TITLE_LENGTH) + "…" : first;
}

function makeHistoryEntry(text, points, time) {
  return {
    id: String(time),
    time: time,
    title: historyTitle(text),
    length: (typeof text === "string" ? text : "").trim().length,
    points: points.slice(),
  };
}

// 새 기록을 맨 위에 넣은 새 목록. 50개가 넘으면 가장 오래된 것부터 버린다.
function addHistory(list, entry) {
  return [entry].concat(list).slice(0, MAX_HISTORY);
}

function removeHistory(list, id) {
  return list.filter((e) => e.id !== id);
}

// localStorage에서 읽은 글을 기록 목록으로 바꾼다. 맞지 않는 기록은 버리고, 깨졌으면 [].
function parseHistory(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.filter((e) =>
    e !== null && typeof e === "object" &&
    typeof e.id === "string" && Number.isFinite(e.time) && typeof e.title === "string" &&
    Array.isArray(e.points) && e.points.length > 0 && e.points.every((p) => typeof p === "string")
  ).slice(0, MAX_HISTORY);
}

// 기록에 보여 줄 시각. 예: "12월 11일 14:05"
function formatTime(time) {
  const d = new Date(time);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${two(d.getHours())}:${two(d.getMinutes())}`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    MIN_LENGTH, MAX_LENGTH, MIN_POINTS, MAX_POINTS, MAX_HISTORY, NO_TITLE,
    MSG_EMPTY, MSG_SHORT, MSG_LONG, MSG_FAIL,
    checkText, formatCount, buildPrompt, parseJson, cleanPoint, extractPoints, readSharedText,
    historyTitle, makeHistoryEntry, addHistory, removeHistory, parseHistory, formatTime,
  };
}
