import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import type { Todo } from "../types/todo";
import { API_BASE, VERIFY_URL } from "../api";
import { mineNonce } from "../utils/pow";

// ── Challenge A: Focus-Flow constants ─────────────────────────────────────────
const MAX_ACTIVE = 5;
const GHOST_DELAY_MS = 15_000; // 15 seconds

type TodoContextType = {
  todos: Todo[];
  fetchTodos: () => Promise<void>;
  addTodo: (title: string) => Promise<void>;
  updateTodo: (id: string, data: { title: string; completed: boolean }) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  // Challenge A — Focus-Flow
  MAX_ACTIVE: number;
  isAtCapacity: boolean;
  firstActiveTodoId: string | undefined;
  // Challenge B — Blockchain
  chainValid: boolean | null;
  verifyChain: () => Promise<void>;
  // Challenge B PoW
  isMining: boolean;
};

const TodoContext = createContext<TodoContextType | undefined>(undefined);

export function TodoProvider({ children }: { children: ReactNode }) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [isMining, setIsMining] = useState(false);

  // Ghost timers: maps todo ID → setTimeout handle
  const ghostTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // ── Cleanup all ghost timers on unmount ────────────────────────────────────
  useEffect(() => {
    return () => {
      ghostTimers.current.forEach((handle) => clearTimeout(handle));
    };
  }, []);

  // ── Challenge A derived values ─────────────────────────────────────────────
  const isAtCapacity = todos.filter((t) => !t.completed).length >= MAX_ACTIVE;
  const firstActiveTodoId = todos.find((t) => !t.completed)?.id;

  // ── Challenge B: verify chain whenever todos change ────────────────────────
  const verifyChain = useCallback(async () => {
    if (todos.length === 0) {
      setChainValid(null);
      return;
    }
    try {
      const res = await fetch(VERIFY_URL);
      const body = await res.json();
      const valid = res.ok;
      setChainValid(valid);
      if (valid) {
        console.log(
          "%c🔗 Chain VALID — all hashes verified",
          "color: #22c55e; font-weight: bold",
          body
        );
      } else {
        console.warn(
          "%c⛔ Chain TAMPERED — integrity check failed",
          "color: #ef4444; font-weight: bold",
          body
        );
      }
    } catch (err) {
      setChainValid(null);
      console.error("Chain verify request failed:", err);
    }
  }, [todos]);

  useEffect(() => {
    verifyChain();
  }, [verifyChain]);

  // ── CRUD ───────────────────────────────────────────────────────────────────
  const fetchTodos = useCallback(async () => {
    const res = await fetch(API_BASE);
    if (res.ok) setTodos(await res.json());
  }, []);

  const addTodo = useCallback(async (title: string) => {
    // Challenge B PoW: mine a valid nonce before posting
    setIsMining(true);
    let nonce: number;
    try {
      nonce = await mineNonce(title.trim());
    } finally {
      setIsMining(false);
    }

    const body = { title: title.trim(), completed: false, nonce };
    console.group("%c📤 POST /api/todos (with PoW nonce)", "color: #60a5fa; font-weight: bold");
    console.log("Request body:", body);
    const res = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const created: Todo = await res.json();
      console.log("%c✔ Created todo:", "color: #22c55e", {
        id: created.id,
        title: created.title,
        hash: created.hash,
        previousHash: created.previousHash,
      });
      console.groupEnd();
      setTodos((prev) => [...prev, created]);
    } else {
      const err = await res.json().catch(() => ({}));
      console.error("%c✘ POST rejected by backend:", "color: #ef4444", err);
      console.groupEnd();
    }
  }, []);

  const deleteTodo = useCallback(async (id: string) => {
    // Cancel any pending ghost timer for this todo
    const handle = ghostTimers.current.get(id);
    if (handle !== undefined) {
      clearTimeout(handle);
      ghostTimers.current.delete(id);
    }
    const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTodos((prev) => prev.filter((t) => t.id !== id));
    }
  }, []);

  const updateTodo = useCallback(
    async (id: string, data: { title: string; completed: boolean }) => {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...data }),
      });
      if (res.ok) {
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, ...data } : t))
        );

        // Challenge A — Ghosting: start/cancel the 15s vanish timer
        if (data.completed) {
          // Start ghost timer
          const timer = setTimeout(() => {
            ghostTimers.current.delete(id);
            // Fire-and-forget backend deletion, then remove from local state
            fetch(`${API_BASE}/${id}`, { method: "DELETE" }).then((r) => {
              if (r.ok) setTodos((prev) => prev.filter((t) => t.id !== id));
            });
          }, GHOST_DELAY_MS);
          ghostTimers.current.set(id, timer);
        } else {
          // Undo: cancel ghost timer so the todo stays permanently
          const existing = ghostTimers.current.get(id);
          if (existing !== undefined) {
            clearTimeout(existing);
            ghostTimers.current.delete(id);
          }
        }
      }
    },
    []
  );

  return (
    <TodoContext.Provider
      value={{
        todos,
        fetchTodos,
        addTodo,
        updateTodo,
        deleteTodo,
        MAX_ACTIVE,
        isAtCapacity,
        firstActiveTodoId,
        chainValid,
        verifyChain,
        isMining,
      }}
    >
      {children}
    </TodoContext.Provider>
  );
}

export function useTodos(): TodoContextType {
  const ctx = useContext(TodoContext);
  if (!ctx) throw new Error("useTodos must be used within TodoProvider");
  return ctx;
}
