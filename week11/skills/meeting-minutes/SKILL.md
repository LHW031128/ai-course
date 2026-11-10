---
name: meeting-minutes
description: 회의 내용(일시, 참석자, 안건, 결정, 할 일)을 받아 회의록을 마크다운(.md) 파일로 정리할 때 쓴다. 보고서나 워드(docx), 엑셀(xlsx) 문서에는 쓰지 않는다.
---

# 회의록 md 만들기

## 규칙

- 파일 이름은 `minutes_YYYYMMDD.md`이다. 날짜는 오늘이 아니라 회의한 날이다.
- 날짜는 모두 `YYYY-MM-DD`로 쓴다. 결정 사항과 할 일 문장 안의 날짜도 바꾼다. 연도가 없는 날짜에는 회의한 해의 연도를 붙이고, 회의 날짜에도 연도가 없으면 오늘의 연도를 쓴다.
- 오늘의 연도는 기억으로 쓰지 않는다. 아래 코드처럼 `datetime.date.today().year`로 구한다.
- 시각은 24시간제 `HH:MM`으로 쓴다. "오후 4시"는 `16:00`이다. 문장 안의 시각도 바꾼다.
- 첫 줄은 `# 회의록: 회의 이름`이다.
- 그 아래에 일시, 장소, 참석자를 한 줄씩 목록으로 쓴다. 참석자는 가나다순으로 정렬해 쉼표로 잇는다.
- 절은 `## 안건`, `## 결정 사항`, `## 할 일` 세 개이고 이 순서다. 다른 절은 만들지 않는다.
- 안건과 결정 사항은 번호 목록(`1.`)으로 쓴다. 다음 회의 일정은 결정 사항에 넣는다.
- 할 일은 `| 담당 | 할 일 | 기한 |` 표로 쓴다. 기한이 빠른 순으로 놓고, 기한이 없으면 `미정`으로 적어 맨 아래에 둔다.
- 받은 내용만 쓴다. 없는 담당자, 기한, 결정을 지어내지 않고 문장을 늘리지 않는다.
- 파일은 `encoding="utf-8"`로 쓴다. Windows에서는 이것을 빼면 cp949로 저장되어 다른 프로그램에서 한글이 깨진다.

## 코드

다음은 다른 회의로 돌려 본 예시다. 내용만 바꿔서 그대로 쓴다. 마지막의 확인 부분까지 한 번에 실행하고, `check ok`가 나오지 않으면 고쳐서 다시 실행한다.

```python
import datetime
import re

def md_table(header, rows):
    lines = ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    for row in rows:
        lines.append("| " + " | ".join(str(v) for v in row) + " |")
    return "\n".join(lines)

YEAR = datetime.date.today().year                       # 받은 날짜에 연도가 없을 때 쓴다
meeting_date = f"{YEAR}-09-04"                          # 회의한 날
filename = "minutes_" + meeting_date.replace("-", "") + ".md"
attendees = sorted(["윤서준", "강하늘", "문지우"])       # 가나다순
todos = [
    ("문지우", "회비 장부 정리", "미정"),
    ("강하늘", "포스터 시안", f"{YEAR}-09-11"),
    ("윤서준", "강의실 예약", f"{YEAR}-09-08"),
]
todos.sort(key=lambda t: (t[2] == "미정", t[2]))      # 기한 빠른 순, 미정은 맨 아래

text = "\n".join([
    "# 회의록: 동아리 2학기 첫 회의",
    "",
    "- 일시: " + meeting_date + " 18:30",
    "- 장소: 학생회관 201호",
    "- 참석자: " + ", ".join(attendees),
    "",
    "## 안건",
    "",
    "1. 신입 회원 모집",
    "2. 회비",
    "",
    "## 결정 사항",
    "",
    f"1. 모집 포스터는 {YEAR}-09-15에 붙인다.",
    f"2. 다음 회의는 {YEAR}-09-18 18:30이다.",
    "",
    "## 할 일",
    "",
    md_table(["담당", "할 일", "기한"], todos),
    "",
])
with open(filename, "w", encoding="utf-8") as f:
    f.write(text)
print("saved", filename)

# 확인
lines = open(filename, encoding="utf-8").read().splitlines()
assert filename == "minutes_" + meeting_date.replace("-", "") + ".md", filename
assert lines[2].startswith("- 일시: " + meeting_date), lines[2]
assert lines[0].startswith("# 회의록: "), lines[0]
assert [l for l in lines if l.startswith("## ")] == ["## 안건", "## 결정 사항", "## 할 일"]
assert "| 담당 | 할 일 | 기한 |" in lines
assert not re.search(r"\d+월 ?\d+일|(오전|오후) ?\d+시", text), "날짜와 시각을 YYYY-MM-DD, HH:MM으로 바꾼다"
print("check ok")
```
