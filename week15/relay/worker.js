// worker.js
// 중계 서버 (Cloudflare Workers).
// 휴대폰 페이지의 요약 요청을 실습 서버의 gemma4로 그대로 넘기고, gemma4의 답을 그대로 돌려준다.
// 이 서버에는 모델이 없다. 실습 서버 주소로만, gemma4 모델로만 넘긴다.
// 실습 서버가 브라우저 요청을 허용하지 않아서(CORS) 브라우저 대신 이 서버가 부르고,
// 이 서버가 페이지 주소(GitHub Pages)에 허용 표시를 붙여 돌려준다.

const UPSTREAM = "https://krchoi.com/gemma4/v1/chat/completions";
const PAGE_ORIGIN = "https://lhw031128.github.io";

const CORS = {
  "Access-Control-Allow-Origin": PAGE_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function reply(status, text) {
  return new Response(text, { status, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8" } });
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "POST") return reply(405, "POST만 받습니다");

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return reply(400, "JSON이 아닙니다");
    }
    if (!body || body.model !== "gemma4") return reply(400, "gemma4 요청만 넘깁니다");

    const r = await fetch(UPSTREAM, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return new Response(r.body, {
      status: r.status,
      headers: { ...CORS, "Content-Type": r.headers.get("Content-Type") || "application/json" },
    });
  },
};
