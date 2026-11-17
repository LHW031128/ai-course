"""나눠 내기 계산기: 금액과 인원수를 넣으면 1인당 금액을 보여 주는 모바일 웹.
영수증 사진을 올리면 실습 서버의 gemma4가 항목과 금액을 읽고, 그 합계를 나눈다."""

from flask import Flask, redirect, render_template, request, url_for
from openai import OpenAIError

# ---- 실습 서버의 gemma4를 부르는 코드 (강의 프롬프트에 있던 그대로) ----
import base64, json, re
from openai import OpenAI

client = OpenAI(base_url="https://krchoi.com/gemma4/v1", api_key="none")

def ask(prompt, image_bytes=None, mime="image/jpeg"):
    content = [{"type": "text", "text": prompt}]
    if image_bytes:
        url = f"data:{mime};base64," + base64.b64encode(image_bytes).decode()
        content.append({"type": "image_url", "image_url": {"url": url}})
    r = client.chat.completions.create(model="gemma4", messages=[{"role": "user", "content": content}])
    return r.choices[0].message.content

def parse_json(text):
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    try:
        return json.loads(m.group(1) if m else text)
    except (json.JSONDecodeError, TypeError):
        return None
# ---- 여기까지 ----

RECEIPT_PROMPT = """이 사진의 영수증에서 산 것마다 이름과 금액을 읽어라.
JSON으로만 답한다. 형식: {"items": [{"name": "아메리카노", "price": 4500}]}
- price는 그 줄의 금액 칸 숫자다. 수량이 2개 이상이면 단가가 아니라 단가×수량인 금액을 쓴다.
- price는 쉼표와 '원' 없이 정수로 쓴다. 할인 줄은 -를 붙인다.
- 합계, 소계, 과세물품가액, 부가세, 카드·현금 결제, 받은 돈, 거스름돈 줄은 넣지 않는다.
- 영수증이 아니거나 글자를 읽을 수 없으면 {"items": []}로 답한다."""

app = Flask(__name__)


def to_int(text, signed=False):
    """'17,000'처럼 쉼표나 띄어쓰기가 섞여도 정수로 바꾼다. 숫자가 아니면 None.
    signed=True면 '-900'처럼 앞의 -도 읽는다 (영수증의 할인 줄)."""
    text = text.replace(",", "").replace(" ", "")
    sign = 1
    if signed and text.startswith("-"):
        sign, text = -1, text[1:]
    if not text.isdecimal() or len(text) > 15:  # 너무 긴 숫자는 받지 않는다
        return None
    return sign * int(text)


def split(total, people):
    """total원을 people명이 나눈다. 나누어떨어지지 않으면 rest명이 1원씩 더 낸다."""
    each, rest = divmod(total, people)
    return {"total": total, "people": people, "each": each, "rest": rest}


def read_receipt(image_bytes, mime):
    """gemma4에게 영수증 사진을 보내 [{"name": 이름, "price": "금액"}, ...]을 받는다.
    못 읽으면 빈 목록. 금액을 숫자로 못 바꾼 줄은 금액을 비워 두고 화면에서 채우게 한다."""
    data = parse_json(ask(RECEIPT_PROMPT, image_bytes, mime) or "")
    rows = data.get("items") if isinstance(data, dict) else data
    if not isinstance(rows, list):
        return []
    items = []
    for row in rows:
        if isinstance(row, dict) and str(row.get("name") or "").strip():
            price = to_int(str(row.get("price")).replace("원", ""), signed=True)
            items.append({"name": str(row["name"]).strip(), "price": "" if price is None else str(price)})
    return items


def items_total(items):
    """영수증 항목의 금액 칸을 더한다. 숫자가 아닌 칸이 있으면 그 칸에 오류를 달고 None."""
    total = 0
    for item in items:
        price = to_int(item["price"], signed=True)
        if price is None:
            item["error"] = "금액을 숫자로 넣어 주세요."
        else:
            item["price"] = f"{price:,}"
            total += price
    return None if any("error" in item for item in items) else total


@app.template_filter("won")
def won(n):
    """17000 → '17,000'"""
    return f"{n:,}"


def page(form=None, items=(), total=None, errors=None, result=None, receipt_error=None):
    """index.html을 그린다. 넘기지 않은 값은 빈 화면의 값이다."""
    return render_template(
        "index.html",
        form=form or {"amount": "", "people": ""},
        items=items,
        total=total,
        errors=errors or {},
        result=result,
        receipt_error=receipt_error,
    )


@app.route("/")
def index():
    args = request.args
    form = {"amount": args.get("amount", "").strip(), "people": args.get("people", "").strip()}
    items = [{"name": n, "price": p.strip()} for n, p in zip(args.getlist("name"), args.getlist("price"))]
    errors = {}

    # 금액: 영수증 항목이 있으면 그 합계, 없으면 금액 칸. 칸이 넘어왔을 때만 검사한다
    total = None
    if items:
        total = items_total(items)
        if total is not None and total < 1:
            errors["total"] = "합계가 1원 이상이어야 해요."
    elif "amount" in args:
        total = to_int(form["amount"])
        if not form["amount"]:
            errors["amount"] = "금액을 넣어 주세요."
        elif total is None:
            errors["amount"] = "금액은 숫자만 넣어 주세요."
        elif total < 1:
            errors["amount"] = "금액은 1원 이상이어야 해요."
        else:
            form["amount"] = f"{total:,}"

    # 인원수: 사진을 막 읽은 화면에서는 아직 안 넣었을 수 있어서 칸이 넘어왔을 때만 검사한다
    people = None
    if "people" in args:
        people = to_int(form["people"])
        if not form["people"]:
            errors["people"] = "인원수를 넣어 주세요."
        elif people is None:
            errors["people"] = "인원수는 숫자만 넣어 주세요."
        elif people < 1:
            errors["people"] = "인원수는 1명 이상이어야 해요."

    result = None
    if not errors and total is not None and people is not None:
        result = split(total, people)
    return page(form, items, total, errors, result)


@app.post("/receipt")
def receipt():
    """영수증 사진을 gemma4로 읽고, 읽은 항목을 주소에 담아 첫 화면으로 보낸다."""
    people = request.form.get("people", "").strip()
    form = {"amount": "", "people": people}
    photo = request.files.get("photo")
    if not photo or not photo.filename:
        return page(form, receipt_error="사진을 골라 주세요.")

    mime = photo.mimetype if photo.mimetype.startswith("image/") else "image/jpeg"
    try:
        items = read_receipt(photo.read(), mime)
    except OpenAIError:
        app.logger.exception("gemma4 호출 실패")
        return page(form, receipt_error="읽지 못했습니다. AI 서버에 연결하지 못했어요. 잠시 뒤 다시 해 보세요.")
    if not items:
        return page(form, receipt_error="읽지 못했습니다. 영수증 글자가 잘 보이게 다시 찍어 주세요.")

    query = {"name": [item["name"] for item in items], "price": [item["price"] for item in items]}
    if people:
        query["people"] = people
    return redirect(url_for("index", **query))


if __name__ == "__main__":
    app.run(debug=True)
