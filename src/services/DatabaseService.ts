import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async () => {
    if (db) return;
    db = await SQLite.openDatabaseAsync('personal_assistant.db');
    await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'in-progress', 'completed')) DEFAULT 'pending',
      priority TEXT CHECK(priority IN ('high', 'medium', 'low')) DEFAULT 'medium',
      due_date TEXT
    );
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      deadline TEXT,
      progress_percentage INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      time TEXT NOT NULL,
      message TEXT NOT NULL,
      is_active INTEGER DEFAULT 1
    );
  `);
    console.log('Database initialized');
};

// --- Tasks ---

export const createTask = async (title: string, priority: 'high' | 'medium' | 'low' = 'medium') => {
    if (!db) await initDatabase();
    const result = await db!.runAsync('INSERT INTO tasks (title, priority) VALUES (?, ?)', title, priority);
    return { id: result.lastInsertRowId, title, priority, status: 'pending', due_date: null };
};

export const updateTaskStatus = async (id: number, status: 'pending' | 'in-progress' | 'completed') => {
    if (!db) await initDatabase();
    await db!.runAsync('UPDATE tasks SET status = ? WHERE id = ?', status, id);
};

export const getTasks = async () => {
    if (!db) await initDatabase();
    return await db!.getAllAsync('SELECT * FROM tasks ORDER BY id DESC');
};

// --- Goals ---

export const createGoal = async (title: string, deadline?: string) => {
    if (!db) await initDatabase();
    const result = await db!.runAsync('INSERT INTO goals (title, deadline) VALUES (?, ?)', title, deadline ?? null);
    return { id: result.lastInsertRowId, title, deadline, progress_percentage: 0 };
};

export const getGoals = async () => {
    if (!db) await initDatabase();
    return await db!.getAllAsync('SELECT * FROM goals ORDER BY id DESC');
};

// --- Reminders ---

export const setReminder = async (time: string, message: string) => {
    if (!db) await initDatabase();
    const result = await db!.runAsync('INSERT INTO reminders (time, message) VALUES (?, ?)', time, message);
    return { id: result.lastInsertRowId, time, message, is_active: 1 };
};

export const getReminders = async () => {
    if (!db) await initDatabase();
    return await db!.getAllAsync('SELECT * FROM reminders WHERE is_active = 1 ORDER BY time ASC');
};

// --- Search ---

export const queryDatabase = async (query: string) => {
    if (!db) await initDatabase();
    const tasks = await db!.getAllAsync('SELECT * FROM tasks WHERE title LIKE ?', `%${query}%`);
    const goals = await db!.getAllAsync('SELECT * FROM goals WHERE title LIKE ?', `%${query}%`);
    return { tasks, goals };
};

// --- Briefing ---

export const getPendingItems = async () => {
    if (!db) await initDatabase();
    const tasks = await db!.getAllAsync('SELECT * FROM tasks WHERE status != ?', 'completed');
    const goals = await db!.getAllAsync('SELECT * FROM goals WHERE progress_percentage < 100');
    return { tasks, goals };
};

