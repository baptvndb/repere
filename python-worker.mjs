import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const PYODIDE_BASE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
let pyodide;

try {
  pyodide = await loadPyodide({ indexURL: PYODIDE_BASE });
  self.postMessage({ type: "ready" });
} catch (error) {
  self.postMessage({ type: "boot-error", message: String(error) });
}

self.onmessage = (event) => {
  const { type, id, code, tests } = event.data || {};
  if (type !== "run" || !pyodide) return;

  try {
    pyodide.globals.set("__repere_student_code", code);
    pyodide.globals.set("__repere_test_code", tests);
    pyodide.runPython(`
import contextlib
import io
__repere_namespace = {"__builtins__": __builtins__}
__repere_buffer = io.StringIO()
with contextlib.redirect_stdout(__repere_buffer):
    exec(__repere_student_code, __repere_namespace)
__repere_output = __repere_buffer.getvalue()
__repere_namespace["__repere_output"] = __repere_output
exec(__repere_test_code, __repere_namespace)
`);
    const output = String(pyodide.runPython("__repere_output"));
    self.postMessage({ type: "result", id, ok: true, output });
  } catch (error) {
    self.postMessage({ type: "result", id, ok: false, error: String(error) });
  }
};
