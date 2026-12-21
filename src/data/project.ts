// The demo project Claude Code works in, ~/projects/demo: one set of files for the thinking, the
// shell and the @ list, so they never disagree on what a file says or how long it is.

export const FILES: Readonly<Record<string, string>> = {
  '.env': 'PORT=8000\nDEBUG=true\n',
  '.gitignore': '.env\n__pycache__/\n*.log\n',
  'README.md':
    '# Hello World\n\nA small web app that greets whoever config.json names.\n\n- [Hello World](#hello-world)\n- [Run](#run)\n\n## Run\n\n    pip install -r requirements.txt\n    python app.py\n\nOpen http://localhost:8000 and the page says:\n\n    Hello World\n',
  'app.py':
    'import json\n\nfrom flask import Flask, render_template\n\nfrom utils import greet\n\napp = Flask(__name__, template_folder="static")\n\nwith open("config.json") as f:\n    config = json.load(f)\n\n\n@app.route("/")\ndef index():\n    return render_template("index.html", text=greet(config["name"]))\n\n\nif __name__ == "__main__":\n    app.run(port=config["port"])\n',
  'config.json': '{\n  "name": "World",\n  "port": 8000\n}\n',
  'requirements.txt': 'flask==3.1.2\npytest==8.4.2\n',
  'utils.py': 'def greet(name):\n    return f"Hello {name}"\n',
  'static/index.html':
    '<!doctype html>\n<title>demo</title>\n<link rel="stylesheet" href="/static/style.css">\n<h1>{{ text }}</h1>\n',
  'static/style.css': 'body {\n  margin: 2rem;\n  font-family: sans-serif;\n}\n',
  'tests/test_app.py':
    'from app import app\n\n\ndef test_index():\n    assert app.test_client().get("/").status_code == 200\n',
  'tests/test_utils.py':
    'from utils import greet\n\n\ndef test_greet():\n    assert greet("World") == "Hello World"\n',
};

/** Tools by the names permission rules use, where the page shows another. */
const RULE_NAME: Readonly<Record<string, string>> = {
  'Web Search': 'WebSearch',
  Update: 'Edit',
  Task: 'Agent',
};
export const toolRule = (name: string) => RULE_NAME[name] ?? name;

/** Whether a rule such as Bash(git:*), Read(*.py) or WebSearch covers a tool call. */
export function covers(rule: string, tool: string, arg: string): boolean {
  const m = /^([^(]+)(?:\((.*)\))?$/s.exec(rule);
  if (!m || m[1] !== tool) return false;
  const what = m[2];
  if (what === undefined || what === '*') return true;
  const glob = what.replace(/:\*$/, '*');
  const like = glob
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${like}$`, 's').test(arg.replace(/^\.\//, '')) || glob === `./${arg}`;
}
