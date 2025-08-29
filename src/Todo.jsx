import React, { useState, useEffect, useMemo, useCallback } from 'react';

const PRIORITY_OPTIONS = [
  { value: 'high', label: '🔴 High' },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'low', label: '🟢 Low' },
];

const STORAGE_KEY = 'todos';

function useLocalStorageState(key, defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore write errors (e.g., storage full / private mode)
    }
  }, [state, key]);

  return [state, setState];
}

const getPrioritySymbol = (level) => {
  return { high: '🔴', medium: '🟡', low: '🟢' }[level] || '';
};

const computeTMinus = (dueDate, completed) => {
  if (!dueDate || dueDate === 'No due date' || completed) return '—';
  const now = new Date();
  const due = new Date(dueDate);
  if (due < now) return '⏰ Overdue';
  const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
};

function Todo() {
  const [task, setTask] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [todos, setTodos] = useLocalStorageState(STORAGE_KEY, []);
  const [darkMode, setDarkMode] = useState(true);
  const [filter, setFilter] = useState('all');

  const addTask = useCallback(() => {
    if (!task.trim()) return;
    setTodos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID?.() || Date.now().toString(),
        text: task.trim(),
        dueDate: dueDate || 'No due date',
        priority,
        createdAt: new Date().toLocaleString(),
        completed: false,
      },
    ]);
    setTask('');
    setDueDate('');
    setPriority('medium');
  }, [task, dueDate, priority, setTodos]);

  const toggleComplete = useCallback(
    (index) => {
      setTodos((prev) => {
        const copy = [...prev];
        copy[index] = { ...copy[index], completed: !copy[index].completed };
        return copy;
      });
    },
    [setTodos]
  );

  const deleteTask = useCallback(
    (index) => {
      setTodos((prev) => prev.filter((_, i) => i !== index));
    },
    [setTodos]
  );

  const clearCompleted = useCallback(() => {
    setTodos((prev) => prev.filter((t) => !t.completed));
  }, [setTodos]);

  const filteredTodos = useMemo(() => {
    return todos.filter((todo) => {
      if (filter === 'completed') return todo.completed;
      if (filter === 'pending') return !todo.completed;
      return true;
    });
  }, [todos, filter]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') addTask();
  };

  const isOverdue = useCallback((todo) => {
    if (!todo.dueDate || todo.dueDate === 'No due date') return false;
    if (todo.completed) return false;
    return new Date(todo.dueDate) < new Date();
  }, []);

  return (
    <div className={`app-wrapper ${darkMode ? 'dark' : 'light'}`} style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside className="sidebar" aria-label="Task filters">
        <h2>☰ Menu</h2>
        <ul>
          <li>
            <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
              📋 All Tasks
            </button>
          </li>
          <li>
            <button aria-pressed={filter === 'completed'} onClick={() => setFilter('completed')}>
              ✅ Completed
            </button>
          </li>
          <li>
            <button aria-pressed={filter === 'pending'} onClick={() => setFilter('pending')}>
              🕓 Pending
            </button>
          </li>
          <li>
            <button onClick={clearCompleted} disabled={!todos.some((t) => t.completed)}>
              🗑️ Clear Completed
            </button>
          </li>
        </ul>
      </aside>

      {/* Main Content */}
      <main className="main-content" aria-label="Main task control">
        <div style={{ position: 'relative', width: '100%' }}>
          <button className="theme-toggle" onClick={() => setDarkMode((m) => !m)} aria-label="Toggle theme">
            {darkMode ? '☀️ Light Mode' : '🌑 Dark Mode'}
          </button>
        </div>
        <h1>🪐 Mission Control: Task Station</h1>
        <p className="subtitle">Initiate, Monitor & Complete Your Missions</p>

        <div className="input-container">
          <input
            type="text"
            placeholder="Enter mission command..."
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="New task"
          />
          <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            className="date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
          />
          <button onClick={addTask} aria-label="Add task">
            🚀 Launch
          </button>
        </div>

        <div style={{ overflowX: 'auto', width: '100%' }}>
          <table className="todo-table" aria-label="Todo list">
            <thead>
              <tr>
                <th>Status</th>
                <th>Task</th>
                <th>Due Date</th>
                <th>Created</th>
                <th>Priority</th>
                <th>T-minus</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTodos.map((todo, index) => (
                <tr
                  key={todo.id || index}
                  className={`${todo.completed ? 'done' : ''} ${isOverdue(todo) ? 'overdue' : ''}`}
                  onClick={() => toggleComplete(index)}
                  aria-label={`Task: ${todo.text}`}
                >
                  <td className="status-icon">{todo.completed ? '✅' : '🛸'}</td>
                  <td className="task-text">
                    {getPrioritySymbol(todo.priority)} {todo.text}
                  </td>
                  <td>{todo.dueDate}</td>
                  <td>{todo.createdAt}</td>
                  <td>{todo.priority}</td>
                  <td>{computeTMinus(todo.dueDate, todo.completed)}</td>
                  <td>
                    <button
                      className="delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTask(index);
                      }}
                      aria-label="Delete task"
                    >
                      ❌
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTodos.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '1rem', opacity: 0.8 }}>
                    No tasks to display.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p align="left">

</p>
        </div>
      </main>
    </div>
  );
}

export default Todo;
