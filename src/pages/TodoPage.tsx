import { useEffect, useState } from "react";
import { useTodos } from "../context/TodoContext";
import AddTodoForm from "../components/AddTodoForm";
import TodoList from "../components/TodoList";
import { TAMPER_URL } from "../api";

export default function TodoPage() {
  const { todos, fetchTodos } = useTodos();
  const [tampering, setTampering] = useState(false);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  const handleSimulateTamper = async () => {
    const first = todos.find((t) => !t.completed) ?? todos[0];
    if (!first) return;
    setTampering(true);
    try {
      await fetch(TAMPER_URL(first.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify("[HACKED] " + first.title),
      });
      // Re-fetch so the chain verification runs and banner appears
      await fetchTodos();
    } finally {
      setTampering(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Todo Manager</h1>
      <AddTodoForm />
      <TodoList />

      {/* Challenge B — Demo: simulate an out-of-band tamper */}
      {todos.length > 0 && (
        <div className="tamper-demo">
          <p className="tamper-demo-label">🔬 Blockchain Demo</p>
          <button
            className="btn btn-tamper"
            onClick={handleSimulateTamper}
            disabled={tampering}
          >
            {tampering ? "Tampering…" : "⚠ Simulate Tamper"}
          </button>
          <span className="tamper-demo-hint">
            Silently mutates a todo without relinking — triggers the TAMPERED banner.
          </span>
        </div>
      )}
    </div>
  );
}
