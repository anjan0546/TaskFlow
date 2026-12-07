// app/api/tasks/route.ts

import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import {
  DEFAULT_TASK_PRIORITY,
  isValidTaskPriority,
  normalizeTaskPriority,
  type TaskPriority,
} from "@/lib/priority";
import Task from "@/models/Task";

function unauthorizedResponse() {
  return NextResponse.json(
    { success: false, message: "Unauthorized" },
    { status: 401 }
  );
}

function formatTask(task: {
  _id: mongoose.Types.ObjectId;
  title: string;
  completed: boolean;
  priority?: unknown;
}) {
  return {
    id: task._id.toString(),
    title: task.title,
    completed: task.completed,
    priority: normalizeTaskPriority(task.priority),
  };
}

// GET: Fetch all tasks for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(request);
    if (!authUser) {
      return unauthorizedResponse();
    }

    await connectDB();

    const tasks = await Task.find({ userId: authUser.userId }).sort({
      createdAt: -1,
    });

    const formattedTasks = tasks.map(formatTask);

    return NextResponse.json(
      { success: true, tasks: formattedTasks },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET tasks error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

// POST: Create a new task for the authenticated user
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(request);
    if (!authUser) {
      return unauthorizedResponse();
    }

    await connectDB();

    const body = await request.json();
    const { title, priority } = body;

    if (typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { success: false, message: "Task title is required" },
        { status: 400 }
      );
    }

    let validatedPriority: TaskPriority = DEFAULT_TASK_PRIORITY;
    if (priority !== undefined) {
      if (!isValidTaskPriority(priority)) {
        return NextResponse.json(
          {
            success: false,
            message: "Priority must be high, medium, or low",
          },
          { status: 400 }
        );
      }
      validatedPriority = priority;
    }

    const task = await Task.create({
      title: title.trim(),
      completed: false,
      priority: validatedPriority,
      userId: authUser.userId,
    });

    return NextResponse.json(
      {
        success: true,
        task: formatTask(task),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST task error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create task" },
      { status: 500 }
    );
  }
}

// PUT: Update an existing task belonging to the authenticated user
export async function PUT(request: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(request);
    if (!authUser) {
      return unauthorizedResponse();
    }

    await connectDB();

    const body = await request.json();
    const { id, title, completed, priority } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Valid task ID is required" },
        { status: 400 }
      );
    }

    const updates: {
      title?: string;
      completed?: boolean;
      priority?: TaskPriority;
    } = {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return NextResponse.json(
          { success: false, message: "Valid title is required" },
          { status: 400 }
        );
      }

      updates.title = title.trim();
    }

    if (completed !== undefined) {
      if (typeof completed !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Completed must be a boolean" },
          { status: 400 }
        );
      }

      updates.completed = completed;
    }

    if (priority !== undefined) {
      if (!isValidTaskPriority(priority)) {
        return NextResponse.json(
          {
            success: false,
            message: "Priority must be high, medium, or low",
          },
          { status: 400 }
        );
      }

      updates.priority = priority;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields to update" },
        { status: 400 }
      );
    }

    const existingTask = await Task.findById(id);

    if (!existingTask) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    if (existingTask.userId.toString() !== authUser.userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: You do not have permission to update this task",
        },
        { status: 403 }
      );
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, userId: authUser.userId },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!task) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        task: formatTask(task),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PUT task error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update task" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a task belonging to the authenticated user
export async function DELETE(request: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(request);
    if (!authUser) {
      return unauthorizedResponse();
    }

    await connectDB();

    const id = request.nextUrl.searchParams.get("id");

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Valid task ID is required" },
        { status: 400 }
      );
    }

    const existingTask = await Task.findById(id);

    if (!existingTask) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    if (existingTask.userId.toString() !== authUser.userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: You do not have permission to delete this task",
        },
        { status: 403 }
      );
    }

    await Task.deleteOne({ _id: id, userId: authUser.userId });

    return NextResponse.json(
      { success: true, message: "Task deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE task error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete task" },
      { status: 500 }
    );
  }
}
