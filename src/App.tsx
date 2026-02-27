import { useState, useEffect, useCallback } from 'react'

// ── Types ──────────────────────────────────────────────────────────────────

type Filter = 'all' | 'active' | 'completed'

interface Task {
  id: string
  text: string
  completed: boolean
  createdAt: string
}

// ── localStorage helpers ───────────────────────────────────────────────────

const STORAGE_KEY = 'darktodo_tasks'

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Task[]
  } catch (err) {
    console.error('Failed to load tasks from localStorage:', err)
    return []
  }
}

function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  } catch (err) {
    console.error('Failed to save tasks to localStorage:', err)
  }
}

// ── Icons ──────────────────────────────────────────────────────────────────

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  )
}

function ClipboardIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-12 h-12"
      aria-hidden="true"
    >
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" ry="1" />
    </svg>
  )
}

// ── TaskItem ───────────────────────────────────────────────────────────────

interface TaskItemProps {
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

function TaskItem({ task, onToggle, onDelete }: TaskItemProps) {
  const [hovered, setHovered] = useState(false)

  return (
    <li
      className="flex items-center gap-3 px-4 py-3 border-b border-slate-700 last:border-b-0 group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-testid="task-item"
    >
      {/* Custom checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? 'Mark as incomplete' : 'Mark as complete'}
        onClick={() => onToggle(task.id)}
        className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors
          ${task.completed
            ? 'bg-indigo-500 border-indigo-500'
            : 'border-slate-500 hover:border-indigo-400 bg-transparent'
          }`}
        data-testid="task-checkbox"
      >
        {task.completed && (
          <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path
              d="M2 6l3 3 5-5"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Task text */}
      <span
        className={`flex-1 text-sm leading-relaxed transition-colors select-none
          ${task.completed
            ? 'text-slate-500 line-through decoration-slate-500'
            : 'text-slate-100'
          }`}
        data-testid="task-text"
      >
        {task.text}
      </span>

      {/* Delete button — visible on hover */}
      <button
        type="button"
        aria-label="Delete task"
        onClick={() => onDelete(task.id)}
        className={`flex-shrink-0 text-slate-500 hover:text-red-400 transition-all
          ${hovered ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        data-testid="delete-button"
      >
        <TrashIcon />
      </button>
    </li>
  )
}

// ── App ────────────────────────────────────────────────────────────────────

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks())
  const [inputValue, setInputValue] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  // Persist on every change
  useEffect(() => {
    saveTasks(tasks)
  }, [tasks])

  // Add task
  const addTask = useCallback(() => {
    const trimmed = inputValue.trim()
    if (!trimmed) return
    const newTask: Task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    setTasks(prev => [...prev, newTask])
    setInputValue('')
  }, [inputValue])

  // Toggle completion
  const toggleTask = useCallback((id: string) => {
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t))
    )
  }, [])

  // Delete task
  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id))
  }, [])

  // Clear completed
  const clearCompleted = useCallback(() => {
    setTasks(prev => prev.filter(t => !t.completed))
  }, [])

  // Derived state
  const remainingCount = tasks.filter(t => !t.completed).length
  const completedCount = tasks.filter(t => t.completed).length

  const filteredTasks = tasks.filter(t => {
    if (filter === 'active') return !t.completed
    if (filter === 'completed') return t.completed
    return true
  })

  const filterLabels: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'completed', label: 'Completed' },
  ]

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center px-4 py-16">
      <div className="w-full max-w-[480px]">

        {/* Header */}
        <h1 className="text-4xl font-extrabold tracking-tight text-indigo-400 mb-8 text-center select-none">
          DarkTodo
        </h1>

        {/* Main card */}
        <div className="bg-slate-800 rounded-xl shadow-2xl overflow-hidden">

          {/* Input row */}
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-700">
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTask()}
              placeholder="What needs to be done?"
              className="flex-1 bg-slate-700 text-slate-100 placeholder-slate-400 text-sm
                         rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500
                         transition-shadow"
              aria-label="New task input"
              data-testid="task-input"
            />
            <button
              type="button"
              onClick={addTask}
              className="flex-shrink-0 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700
                         text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
              aria-label="Add task"
              data-testid="add-button"
            >
              Add
            </button>
          </div>

          {/* Task list */}
          {filteredTasks.length > 0 ? (
            <ul data-testid="task-list">
              {filteredTasks.map(task => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />
              ))}
            </ul>
          ) : (
            <div
              className="flex flex-col items-center gap-3 py-14 text-slate-400"
              data-testid="empty-state"
            >
              <ClipboardIcon />
              <p className="text-sm font-medium">
                {tasks.length === 0
                  ? 'No tasks yet — add one above!'
                  : 'No tasks match this filter.'}
              </p>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700 text-xs text-slate-400">
            {/* Counter */}
            <span data-testid="task-counter">
              {remainingCount} {remainingCount === 1 ? 'task' : 'tasks'} left
            </span>

            {/* Filter tabs */}
            <div className="flex items-center gap-1" role="group" aria-label="Filter tasks">
              {filterLabels.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2 py-1 rounded-md transition-colors font-medium
                    ${filter === key
                      ? 'text-indigo-400 bg-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                    }`}
                  aria-pressed={filter === key}
                  data-testid={`filter-${key}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Clear completed */}
            <button
              type="button"
              onClick={clearCompleted}
              disabled={completedCount === 0}
              className={`transition-colors
                ${completedCount > 0
                  ? 'text-slate-400 hover:text-red-400 cursor-pointer'
                  : 'text-slate-600 cursor-default'
                }`}
              data-testid="clear-completed"
            >
              Clear completed
            </button>
          </div>
        </div>

        {/* Sub-footer */}
        <p className="mt-6 text-center text-xs text-slate-600 select-none">
          Tasks auto-saved · {tasks.length} total
        </p>
      </div>
    </div>
  )
}
