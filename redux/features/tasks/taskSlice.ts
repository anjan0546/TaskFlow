
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { normalizeTaskPriority, type TaskPriority } from "@/lib/priority";

export type { TaskPriority };

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
}

interface TaskState {
  tasks: Task[];
}

const initialState: TaskState = {
  tasks: [],
};

const taskSlice = createSlice({
  name: "tasks",
  initialState,

  reducers: {
    addTask: (state, action: PayloadAction<Task>) => {
      state.tasks.unshift({
        ...action.payload,
        priority: normalizeTaskPriority(action.payload.priority),
      });
    },

    deleteTask: (state, action: PayloadAction<string>) => {
      state.tasks = state.tasks.filter(
        (task) => task.id !== action.payload
      );
    },

    toggleTask: (state, action: PayloadAction<string>) => {
      const task = state.tasks.find(
        (task) => task.id === action.payload
      );

      if (task) {
        task.completed = !task.completed;
      }
    },

    setTasks: (state, action: PayloadAction<Task[]>) => {
      state.tasks = action.payload.map((task) => ({
        ...task,
        priority: normalizeTaskPriority(task.priority),
      }));
    },

    editTask: (
      state,
      action: PayloadAction<{
        id: string;
        title?: string;
        priority?: TaskPriority;
      }>
    ) => {
      const { id, title, priority } = action.payload;

      const task = state.tasks.find((task) => task.id === id);

      if (task) {
        if (title !== undefined) {
          task.title = title;
        }
        if (priority !== undefined) {
          task.priority = normalizeTaskPriority(priority);
        }
      }
    },

    clearTasks: (state) => {
      state.tasks = [];
    },
  },
});

export const {
  addTask,
  deleteTask,
  toggleTask,
  setTasks,
  editTask,
  clearTasks,
} = 
  taskSlice.actions;

export default taskSlice.reducer;
