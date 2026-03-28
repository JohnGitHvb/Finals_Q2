import { useForm } from "react-hook-form";
import type { SubmitHandler } from "react-hook-form";
import { useTodos } from "../context/TodoContext";

type FormValues = { title: string };

export default function AddTodoForm() {
  const { addTodo, isAtCapacity, MAX_ACTIVE, isMining } = useTodos();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>();

  const onSubmit: SubmitHandler<FormValues> = async ({ title }) => {
    await addTodo(title.trim());
    reset();
  };

  const isDisabled = isSubmitting || isMining || isAtCapacity;

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="add-todo-form">
        <input
          type="text"
          placeholder="What needs to be done?"
          className={`todo-input${errors.title ? " input-error" : ""}`}
          disabled={isAtCapacity || isMining}
          {...register("title", { required: "Title cannot be empty." })}
        />
        <button type="submit" className="btn btn-primary" disabled={isDisabled}>
          {isMining ? "⛏ Mining…" : "Add"}
        </button>
        {errors.title && (
          <span className="error-msg">{errors.title.message}</span>
        )}
      </form>
      {/* Challenge A — Capacity warning */}
      {isAtCapacity && (
        <p className="capacity-warning">
          ⚠️ Max {MAX_ACTIVE} active tasks reached. Complete a task before adding more.
        </p>
      )}
    </>
  );
}
