"use client";

export function DeleteButton() {
  return (
    <button
      onClick={(event) => {
        if (!window.confirm("Delete this analysis? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
      className="text-sm font-medium text-rose-600 hover:underline"
    >
      Delete
    </button>
  );
}
