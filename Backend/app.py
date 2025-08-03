from flask import Flask, request, jsonify
from flask_cors import CORS
import openai
import re
import os
from dotenv import load_dotenv

app = Flask(__name__)
CORS(app)

load_dotenv()

client = openai.OpenAI(
    api_key=os.getenv("OPENROUTER_API_KEY"),
    base_url="https://openrouter.ai/api/v1"
)

def convert_markdown_table_to_html(text):
    lines = text.strip().split("\n")
    table_lines = []
    inside_table = False
    html_output = []

    for line in lines:
        if "|" in line:
            table_lines.append(line)
            inside_table = True
        else:
            if inside_table and table_lines:
                html_output.append(markdown_table_to_html(table_lines))
                table_lines = []
                inside_table = False
            html_output.append(line)

    if table_lines:
        html_output.append(markdown_table_to_html(table_lines))

    return "<br>".join(html_output)

def markdown_table_to_html(lines):
    headers = [cell.strip() for cell in lines[0].split("|") if cell.strip()]
    html = ['<table class="chat-table"><thead><tr>']
    for h in headers:
        html.append(f"<th>{h}</th>")
    html.append("</tr></thead><tbody>")

    for line in lines[2:]:  # skipping header + separator
        if "|" in line:
            row = [cell.strip() for cell in line.split("|") if cell.strip()]
            html.append("<tr>")
            for cell in row:
                html.append(f"<td>{cell}</td>")
            html.append("</tr>")
    html.append("</tbody></table>")
    return "".join(html)

def format_bot_response(text):
    # Headings with #
    text = re.sub(r"^# (.*)$", r"<h4 style='color:#ff4081;'>\1</h4>", text, flags=re.MULTILINE)

    # ✅ Numbered headings like "1. Title:", "2) Topic:"
    text = re.sub(r"^(\d+[.)]\s[^:\n]+:)", r"<h4 style='color:#333; font-weight:600;'>\1</h4>", text, flags=re.MULTILINE)

    # Bold & Italic
    text = re.sub(r"\*\*(.*?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*(.*?)\*", r"<i>\1</i>", text)

    # Markdown tables
    text = convert_markdown_table_to_html(text)

    # Line breaks
    text = text.replace("\n", "<br>")

    return text



@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get("message")

    try:
        response = client.chat.completions.create(
            model="mistralai/mistral-7b-instruct",
            messages=[{"role": "user", "content": message}]
        )

        content = response.choices[0].message.content.strip()
        
        # ✅ Use formatter for bold, headings, tables, etc.
        formatted_content = format_bot_response(content)

        reply = f"🤖 ASAD's Chatbot:<br><br>{formatted_content}"
        return jsonify({"reply": reply})
    except Exception as e:
        return jsonify({"reply": f"❌ Error: {str(e)}"}), 500

if __name__ == '__main__':
    app.run(debug=True)
