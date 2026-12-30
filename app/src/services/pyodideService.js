// Real Python Execution Engine via Pyodide (WebAssembly CPython 3.x)
// Explicitly executes genuine CPython — never simulated in JavaScript.
// Uses sys.stdout / sys.stderr StringIO redirection for 100% deterministic capture!

const PYODIDE_SOURCES = [
  {
    script: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js',
    indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
  },
  {
    script: 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js',
    indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/',
  },
];

let pyodidePromise = null;
let pyodideInstance = null;

export function getPyodideStatus() {
  if (pyodideInstance) return 'ready';
  if (pyodidePromise) return 'loading';
  return 'idle';
}

function injectScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.loadPyodide) return resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.pyodide = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not reach ${src}`));
    document.head.appendChild(script);
  });
}

export async function loadPyodideEngine(onProgress) {
  if (pyodideInstance) return pyodideInstance;
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async () => {
    let lastError = null;
    for (const source of PYODIDE_SOURCES) {
      try {
        onProgress?.('Summoning CPython WebAssembly runtime...');
        if (!window.loadPyodide) {
          await injectScript(source.script);
        }
        onProgress?.('Initializing Python 3 interpreter...');
        const py = await window.loadPyodide({ indexURL: source.indexURL });
        pyodideInstance = py;
        onProgress?.('Pyodide CPython ready — executing genuine Python 3 in WebAssembly!');
        return py;
      } catch (err) {
        lastError = err;
      }
    }
    pyodidePromise = null;
    throw lastError || new Error('Could not load Pyodide from CDN. Check your internet connection.');
  })();

  return pyodidePromise;
}

// Execute user Python code with guaranteed StringIO stdout/stderr capture
export async function runPythonCode(code, stdinLines = []) {
  const py = await loadPyodideEngine();
  const start = performance.now();

  const runner = `
import sys, io, traceback, builtins, json

_pq_out = io.StringIO()
_pq_err = io.StringIO()
_pq_old_out, _pq_old_err, _pq_old_in = sys.stdout, sys.stderr, builtins.input
_pq_inputs = json.loads(${JSON.stringify(JSON.stringify(stdinLines))})
_pq_idx = 0

def _pq_input(prompt=""):
    global _pq_idx
    if prompt:
        _pq_out.write(str(prompt))
    if _pq_idx < len(_pq_inputs):
        val = str(_pq_inputs[_pq_idx])
        _pq_idx += 1
        return val
    return ""

sys.stdout = _pq_out
sys.stderr = _pq_err
builtins.input = _pq_input
_pq_ok = True

try:
    _pq_ns = {"__name__": "__main__"}
    exec(compile(${JSON.stringify(code)}, "<solution>", "exec"), _pq_ns)
except Exception:
    _pq_ok = False
    traceback.print_exc(file=_pq_err)
finally:
    sys.stdout = _pq_old_out
    sys.stderr = _pq_old_err
    builtins.input = _pq_old_in

json.dumps({
    "ok": _pq_ok,
    "stdout": _pq_out.getvalue(),
    "stderr": _pq_err.getvalue(),
})
`;

  const raw = await py.runPythonAsync(runner);
  const result = JSON.parse(raw);
  return {
    ok: result.ok,
    stdout: (result.stdout || '').replace(/\n$/, ''),
    stderr: (result.stderr || '').trim(),
    durationMs: Math.round(performance.now() - start),
  };
}

// Execute user Python code AND test assertions cleanly!
// FIXED: Inject `_pq_ns` into itself (and also expose `_pq_test_globals`) so assertions
// referencing `_pq_ns['var']` never throw NameError!
export async function verifyPythonChallenge(code, testScript) {
  const py = await loadPyodideEngine();
  const start = performance.now();

  const runner = `
import sys, io, traceback, builtins, json

_pq_out = io.StringIO()
_pq_old_out, _pq_old_in = sys.stdout, builtins.input
def _pq_safe_input(prompt=""):
    if prompt:
        _pq_out.write(str(prompt))
    return ""

sys.stdout = _pq_out
builtins.input = _pq_safe_input
_pq_passed = True
_pq_error = ""

try:
    _pq_ns = {"__name__": "__main__"}
    exec(compile(${JSON.stringify(code)}, "<solution>", "exec"), _pq_ns)
    # Build dedicated test namespace with reference to user namespace (_pq_ns)
    _pq_test_env = {"_pq_ns": _pq_ns, "__builtins__": __builtins__}
    exec(compile(${JSON.stringify(testScript)}, "<tests>", "exec"), _pq_test_env)
except AssertionError as e:
    _pq_passed = False
    _pq_error = str(e) or "Assertion failed — double-check your variable names and values."
except Exception:
    _pq_passed = False
    _pq_error = traceback.format_exc()
finally:
    sys.stdout = _pq_old_out
    builtins.input = _pq_old_in

json.dumps({
    "passed": _pq_passed,
    "stdout": _pq_out.getvalue(),
    "error": _pq_error,
})
`;

  const raw = await py.runPythonAsync(runner);
  const result = JSON.parse(raw);
  return {
    passed: result.passed,
    stdout: (result.stdout || '').replace(/\n$/, ''),
    error: result.error ? result.error.trim() : null,
    durationMs: Math.round(performance.now() - start),
  };
}
