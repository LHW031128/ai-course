// test_model.js
// 2단계: 예시 글을 gemma4로 요약해 보고, 요약이 PLAN.md 4절의 규칙을 지키는지 검사한다.
// 실행: node test_model.js
// Node의 fetch는 CORS를 따지지 않으므로, 서버의 브라우저 허용 설정과 상관없이 모델의 답을 볼 수 있다.
// 중계 서버를 거쳐 검사하려면 API_URL에 중계 서버 주소를 넣고 실행한다 (5단계).

const API_URL = process.env.API_URL || "https://krchoi.com/gemma4/v1/chat/completions";

const fs = require("fs");
const path = require("path");
const { checkText, buildPrompt, extractPoints, extractTitle } = require("./logic.js");

// index.html의 ask와 같은 함수 (수업 코드). 부르는 주소만 API_URL로 바꿀 수 있다
async function ask(prompt, imageUrl) {
  const content = [{ type: "text", text: prompt }];
  if (imageUrl) content.push({ type: "image_url", image_url: { url: imageUrl } });
  const r = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gemma4", messages: [{ role: "user", content: content }] })
  });
  const data = await r.json();
  return data.choices[0].message.content;
}

// must: 요약에 꼭 들어 있어야 하는 말 (공지의 기간, 장소처럼 놓치면 안 되는 정보)
const SAMPLES = [
  { file: "samples/notice.txt", name: "학교 공지(장학금 신청)", must: ["1월 5일", "1월 19일"] },
  { file: "samples/library.txt", name: "짧은 공지(도서관 휴관)", must: ["12월 24일", "공학관"] },
  { file: "samples/post.txt", name: "긴 게시글(난방비)", must: ["보일러"] },
];
const RUNS = 3;

function problemsOf(points, must, title) {
  if (points === null) return ["핵심을 꺼내지 못함(3개 미만이거나 JSON 아님)"];
  const problems = [];
  if (title === "") problems.push("제목 없음");          // 8단계: 모델이 제목도 짓는다
  for (const p of points) {
    if (p.includes("\n")) problems.push("줄바꿈이 있는 핵심");
    if ((p.match(/[.!?](\s|$)/g) || []).length > 1) problems.push("두 문장 이상인 핵심");
  }
  for (const m of must) {
    if (!points.some((p) => p.includes(m))) problems.push(`"${m}" 빠짐`);
  }
  return problems;
}

(async () => {
  let ok = 0;
  let total = 0;
  for (const s of SAMPLES) {
    const text = fs.readFileSync(path.join(__dirname, s.file), "utf8");
    console.log(`\n## ${s.name}: ${text.trim().length}자, 입력 검사 ${checkText(text) || "통과"}`);
    for (let i = 1; i <= RUNS; i++) {
      total++;
      const t0 = Date.now();
      let points = null;
      let title = "";
      let error = "";
      try {
        const answer = await ask(buildPrompt(text));
        points = extractPoints(answer);
        title = extractTitle(answer);
      } catch (e) {
        error = String(e);
      }
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      const problems = error ? [error] : problemsOf(points, s.must, title);
      if (problems.length === 0) ok++;
      const count = points ? `${points.length}개` : "-";
      console.log(`#${i} ${sec}초 ${count} ${problems.length ? "문제: " + problems.join(", ") : "통과"}  제목: ${title || "-"}`);
      if (points) points.forEach((p, k) => console.log(`   ${k + 1}. ${p}`));
    }
  }
  console.log(`\n통과 ${ok}/${total}`);
  process.exit(ok === total ? 0 : 1);
})();
