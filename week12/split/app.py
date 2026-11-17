"""나눠 내기 계산기: 금액과 인원수를 넣으면 1인당 금액을 보여 주는 모바일 웹."""

from flask import Flask, render_template, request

app = Flask(__name__)


def to_int(text):
    """'17,000'처럼 쉼표나 띄어쓰기가 섞여도 정수로 바꾼다. 숫자가 아니면 None."""
    text = text.replace(",", "").replace(" ", "")
    if not text.isdecimal() or len(text) > 15:  # 너무 긴 숫자는 받지 않는다
        return None
    return int(text)


def split(total, people):
    """total원을 people명이 나눈다. 나누어떨어지지 않으면 rest명이 1원씩 더 낸다."""
    each, rest = divmod(total, people)
    return {"total": total, "people": people, "each": each, "rest": rest}


@app.template_filter("won")
def won(n):
    """17000 → '17,000'"""
    return f"{n:,}"


@app.route("/")
def index():
    form = {
        "amount": request.args.get("amount", "").strip(),
        "people": request.args.get("people", "").strip(),
    }
    errors = {}
    result = None

    if request.args:  # [계산하기]를 눌렀을 때만 검사한다
        amount = to_int(form["amount"])
        if not form["amount"]:
            errors["amount"] = "금액을 넣어 주세요."
        elif amount is None:
            errors["amount"] = "금액은 숫자만 넣어 주세요."
        elif amount < 1:
            errors["amount"] = "금액은 1원 이상이어야 해요."

        people = to_int(form["people"])
        if not form["people"]:
            errors["people"] = "인원수를 넣어 주세요."
        elif people is None:
            errors["people"] = "인원수는 숫자만 넣어 주세요."
        elif people < 1:
            errors["people"] = "인원수는 1명 이상이어야 해요."

        if not errors:
            result = split(amount, people)

    return render_template("index.html", form=form, errors=errors, result=result)


if __name__ == "__main__":
    app.run(debug=True)
