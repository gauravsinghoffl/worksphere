
"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  createProject,
  createTask,
  getProjects,
  getTasks,
  updateTaskStatus,
  getTeams,
  createTeam,
  getInvitations,
  createInvitation,
} from "@/lib/api";

type Props = {
  role: string;
  section: string;
};

type Project = {
  id: string;
  name: string;
  description?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
};

type TaskStatus =
  | "todo"
  | "in_progress"
  | "review"
  | "completed"
  | "blocked";

type TaskItem = {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: "low" | "medium" | "high" | "urgent";
  version?: number;
  project_id?: string;
  projectId?: string;
};

type Team = {
  id: string;
  name: string;
  description?: string;
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  status?: string;
};

function getList<T>(result: unknown, key: string): T[] {
  if (Array.isArray(result)) return result as T[];

  if (typeof result === "object" && result !== null) {
    const value = (result as Record<string, unknown>)[key];
    return Array.isArray(value) ? (value as T[]) : [];
  }

  return [];
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export default function WorkspaceSection({ role, section }: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);

  const [loading, setLoading] = useState(true);
  const [submittingProject, setSubmittingProject] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectStatus, setProjectStatus] =
    useState<"planned" | "active" | "on_hold" | "completed" | "cancelled">("planned");
  const [projectStartDate, setProjectStartDate] = useState("");
  const [projectEndDate, setProjectEndDate] = useState("");

  const [projectId, setProjectId] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] =
    useState<"low" | "medium" | "high" | "urgent">("medium");

  const [teamName, setTeamName] = useState("");
  const [teamDescription, setTeamDescription] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<"owner" | "manager" | "member" | "auditor">("member");
  const [inviteTeamId, setInviteTeamId] = useState("");

  const normalizedRole = (role || "")
    .toLowerCase()
    .replace(/\s+/g, "_");

  const canManage = [
    "owner",
    "organization_owner",
    "admin",
    "manager",
  ].includes(normalizedRole);

  const accessToken =
    typeof window !== "undefined"
      ? sessionStorage.getItem("accessToken") || ""
      : "";

  const organizationId =
    typeof window !== "undefined"
      ? sessionStorage.getItem("organizationId") || ""
      : "";

  const showMessage = (text: string) => {
    setMessage(text);
    setError("");
  };

  const showError = (text: string) => {
    setError(text);
    setMessage("");
  };

  const loadData = useCallback(async () => {
    if (!accessToken || !organizationId) {
      setLoading(false);
      showError("Please log in again. Your session is missing.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      if (section === "projects" || section === "tasks") {
        const projectResult: unknown = await getProjects(
          organizationId,
          accessToken
        );

        const projectList = getList<Project>(projectResult, "projects");
        setProjects(projectList);

        if (projectList.length > 0) {
          setProjectId((current) =>
            projectList.some((project) => project.id === current)
              ? current
              : projectList[0].id
          );
        } else {
          setProjectId("");
        }

        if (section === "tasks" && projectList.length > 0) {
          const selectedProject =
            projectList.find((project) => project.id === projectId) ??
            projectList[0];

          const taskResult: unknown = await getTasks(
            organizationId,
            selectedProject.id,
            accessToken
          );

          setTasks(getList<TaskItem>(taskResult, "tasks"));
        } else if (section === "tasks") {
          setTasks([]);
        }
      }

      if (section === "team") {
        const [teamResult, invitationResult] = await Promise.all([
          getTeams(organizationId, accessToken),
          getInvitations(organizationId, accessToken),
        ]);

        setTeams(getList<Team>(teamResult, "teams"));
        setInvitations(
          getList<Invitation>(invitationResult, "invitations")
        );
      }
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Unable to load workspace data."));
    } finally {
      setLoading(false);
    }
  }, [accessToken, organizationId, section, projectId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (section !== "tasks" || !accessToken || !organizationId) {
      return;
    }

    const controller = new AbortController();
    let retryTimer: number | undefined;

    async function connectToRealtime(): Promise<void> {
      while (!controller.signal.aborted) {
        try {
          const response = await fetch(
            `${API_BASE_URL}/realtime/stream?organizationId=${encodeURIComponent(
              organizationId
            )}`,
            {
              method: "GET",
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "text/event-stream",
              },
              cache: "no-store",
              signal: controller.signal,
            }
          );

          if (!response.ok) {
            throw new Error(`Realtime connection failed (${response.status})`);
          }

          if (!response.body) {
            throw new Error("Realtime stream is unavailable.");
          }

          setRealtimeConnected(true);

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          try {
            while (!controller.signal.aborted) {
              const result = await reader.read();

              if (result.done) break;

              buffer += decoder.decode(result.value, { stream: true });

              const events = buffer.split(/\r?\n\r?\n/);
              buffer = events.pop() ?? "";

              for (const rawEvent of events) {
                const lines = rawEvent.split(/\r?\n/);
                let eventName = "";

                for (const line of lines) {
                  if (line.startsWith("event:")) {
                    eventName = line.slice(6).trim();
                  }
                }

                if (
                  eventName === "task.created" ||
                  eventName === "task.updated"
                ) {
                  void loadData();
                }

                if (eventName === "connected") {
                  setRealtimeConnected(true);
                }
              }
            }
          } finally {
            await reader.cancel().catch(() => undefined);
          }

          if (!controller.signal.aborted) {
            throw new Error("Realtime connection closed.");
          }
        } catch {
          if (controller.signal.aborted) break;

          setRealtimeConnected(false);

          await new Promise<void>((resolve) => {
            retryTimer = window.setTimeout(resolve, 3000);
          });
        }
      }
    }

    void connectToRealtime();

    return () => {
      controller.abort();

      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [accessToken, organizationId, section, loadData]);

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) {
      showError("You do not have permission to create projects.");
      return;
    }

    if (projectName.trim().length < 2) {
      showError("Project name must contain at least 2 characters.");
      return;
    }

    if (
      projectStartDate &&
      projectEndDate &&
      projectEndDate < projectStartDate
    ) {
      showError("End date cannot be earlier than start date.");
      return;
    }

    try {
      setSubmittingProject(true);
      setError("");
      setMessage("");

      await createProject({
        organizationId,
        name: projectName.trim(),
        description: projectDescription.trim(),
        status: projectStatus,
        startDate: projectStartDate || undefined,
        endDate: projectEndDate || undefined,
        accessToken,
      });

      setProjectName("");
      setProjectDescription("");
      setProjectStatus("planned");
      setProjectStartDate("");
      setProjectEndDate("");

      showMessage("Project created successfully.");
      await loadData();
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Could not create project."));
    } finally {
      setSubmittingProject(false);
    }
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!projectId) {
      showError("Please select a project first.");
      return;
    }

    if (!taskTitle.trim()) {
      showError("Please enter a task title.");
      return;
    }

    try {
      await createTask({
        organizationId,
        projectId,
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        priority: taskPriority,
        accessToken,
      });

      setTaskTitle("");
      setTaskDescription("");
      setTaskPriority("medium");

      showMessage("Task created successfully.");
      await loadData();
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Could not create task."));
    }
  }

  async function handleStatusChange(task: TaskItem, newStatus: string) {
    try {
      await updateTaskStatus({
        taskId: task.id,
        organizationId,
        status: newStatus as TaskStatus,
        expectedVersion: task.version ?? 1,
        accessToken,
      });

      showMessage("Task status updated.");
      await loadData();
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Could not update task status."));
    }
  }

  async function handleCreateTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!teamName.trim()) {
      showError("Enter a team name.");
      return;
    }

    try {
      await createTeam({
        organizationId,
        name: teamName.trim(),
        description: teamDescription.trim(),
        accessToken,
      });

      setTeamName("");
      setTeamDescription("");
      showMessage("Team created successfully.");
      await loadData();
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Could not create team."));
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!inviteEmail.trim()) {
      showError("Enter an email address.");
      return;
    }

    try {
      await createInvitation({
        organizationId,
        teamId: inviteTeamId || undefined,
        email: inviteEmail.trim(),
        role: inviteRole,
        accessToken,
      });

      setInviteEmail("");
      setInviteTeamId("");
      showMessage("Invitation created successfully.");
      await loadData();
    } catch (err: unknown) {
      showError(getErrorMessage(err, "Could not create invitation."));
    }
  }

  const heading = section.charAt(0).toUpperCase() + section.slice(1);

  return (
    <main className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{heading}</h1>
        <p className="mt-1 text-sm text-gray-500">
          WorkSphere {role} workspace
        </p>
      </div>

      {section === "tasks" && (
        <p className="text-sm" aria-live="polite" role="status">
          <span className={realtimeConnected ? "text-green-700" : "text-gray-500"}>
            {realtimeConnected
              ? "Live task updates connected"
              : "Connecting to live task updates..."}
          </span>
        </p>
      )}

      {message && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-600">Loading workspace...</p>
      ) : (
        <>
          {section === "projects" && (
            <div className="space-y-6">
              {canManage && (
                <section className="rounded-xl border bg-white p-6 shadow-sm">
                  <h2 className="mb-5 text-xl font-semibold">
                    Create New Project
                  </h2>

                  <form onSubmit={handleCreateProject} className="space-y-4">
                    <div>
                      <label htmlFor="project-name" className="mb-1 block text-sm font-medium text-gray-700">
                        Project Name
                      </label>
                      <input
                        id="project-name"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="Enter project name"
                        minLength={2}
                        maxLength={150}
                        required
                        className="w-full rounded-lg border border-gray-300 p-3"
                      />
                    </div>

                    <div>
                      <label htmlFor="project-description" className="mb-1 block text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <textarea
                        id="project-description"
                        value={projectDescription}
                        onChange={(e) => setProjectDescription(e.target.value)}
                        placeholder="Describe the project"
                        maxLength={5000}
                        rows={3}
                        className="w-full rounded-lg border border-gray-300 p-3"
                      />
                    </div>

                    <div>
                      <label htmlFor="project-status" className="mb-1 block text-sm font-medium text-gray-700">
                        Status
                      </label>
                      <select
                        id="project-status"
                        value={projectStatus}
                        onChange={(e) => setProjectStatus(e.target.value as typeof projectStatus)}
                        className="w-full rounded-lg border border-gray-300 p-3"
                      >
                        <option value="planned">Planned</option>
                        <option value="active">Active</option>
                        <option value="on_hold">On Hold</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="project-start" className="mb-1 block text-sm font-medium text-gray-700">
                          Start Date
                        </label>
                        <input
                          id="project-start"
                          type="date"
                          value={projectStartDate}
                          onChange={(e) => setProjectStartDate(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 p-3"
                        />
                      </div>

                      <div>
                        <label htmlFor="project-end" className="mb-1 block text-sm font-medium text-gray-700">
                          End Date
                        </label>
                        <input
                          id="project-end"
                          type="date"
                          min={projectStartDate || undefined}
                          value={projectEndDate}
                          onChange={(e) => setProjectEndDate(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 p-3"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingProject}
                      className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submittingProject ? "Creating Project..." : "Create Project"}
                    </button>
                  </form>
                </section>
              )}

              <section className="rounded-xl border bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Your Projects</h2>

                {projects.length === 0 ? (
                  <p className="text-gray-500">No projects found. Create your first project above.</p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {projects.map((project) => (
                      <div key={project.id} className="rounded-lg border p-5">
                        <h3 className="text-lg font-semibold">{project.name}</h3>
                        {project.description && (
                          <p className="mt-2 text-sm text-gray-600">{project.description}</p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                            {(project.status || "planned").replace("_", " ")}
                          </span>
                        </div>
                        {project.start_date && (
                          <p className="mt-2 text-xs text-gray-500">
                            Starts: {project.start_date.slice(0, 10)}
                          </p>
                        )}
                        {project.end_date && (
                          <p className="mt-1 text-xs text-gray-500">
                            Ends: {project.end_date.slice(0, 10)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {section === "tasks" && (
            <div className="space-y-6">
              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Create New Task</h2>

                {canManage ? (
                  <form onSubmit={handleCreateTask} className="space-y-4">
                    <div>
                      <label htmlFor="task-project" className="mb-1 block text-sm font-medium text-gray-700">
                        Project
                      </label>
                      <select
                        id="task-project"
                        value={projectId}
                        onChange={(e) => setProjectId(e.target.value)}
                        required
                        className="w-full rounded-lg border border-gray-300 p-3"
                      >
                        <option value="">Select a project</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="task-title" className="mb-1 block text-sm font-medium text-gray-700">
                        Task Title
                      </label>
                      <input
                        id="task-title"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Enter task title"
                        required
                        minLength={2}
                        maxLength={200}
                        className="w-full rounded-lg border border-gray-300 p-3"
                      />
                    </div>

                    <div>
                      <label htmlFor="task-description" className="mb-1 block text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <textarea
                        id="task-description"
                        value={taskDescription}
                        onChange={(e) => setTaskDescription(e.target.value)}
                        placeholder="Describe the task"
                        rows={3}
                        className="w-full rounded-lg border border-gray-300 p-3"
                      />
                    </div>

                    <div>
                      <label htmlFor="task-priority" className="mb-1 block text-sm font-medium text-gray-700">
                        Priority
                      </label>
                      <select
                        id="task-priority"
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as typeof taskPriority)}
                        className="w-full rounded-lg border border-gray-300 p-3"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={!projects.length}
                      className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Create Task
                    </button>

                    {!projects.length && (
                      <p className="text-sm text-amber-700">
                        Create a project before adding tasks.
                      </p>
                    )}
                  </form>
                ) : (
                  <p className="text-gray-500">You do not have permission to create tasks.</p>
                )}
              </section>

              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">All Tasks</h2>

                {tasks.length === 0 ? (
                  <p className="text-gray-500">No tasks found.</p>
                ) : (
                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div key={task.id} className="flex flex-col justify-between gap-3 rounded-lg border p-4 md:flex-row md:items-center">
                        <div>
                          <h3 className="font-semibold text-gray-900">{task.title}</h3>
                          {task.description && <p className="mt-1 text-sm text-gray-500">{task.description}</p>}
                          <p className="mt-2 text-sm text-gray-500">Priority: {task.priority}</p>
                        </div>

                        <label className="flex flex-col gap-1 text-sm text-gray-600">
                          Task status
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task, e.target.value)}
                            className="rounded-lg border border-gray-300 p-2"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="completed">Completed</option>
                            <option value="blocked">Blocked</option>
                          </select>
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {section === "team" && (
            <div className="space-y-6">
              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Create Team</h2>

                <form onSubmit={handleCreateTeam} className="space-y-4">
                  <input
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Team name"
                    required
                    className="w-full rounded-lg border p-3"
                  />
                  <textarea
                    value={teamDescription}
                    onChange={(e) => setTeamDescription(e.target.value)}
                    placeholder="Team description"
                    className="w-full rounded-lg border p-3"
                    rows={3}
                  />
                  <button type="submit" className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700">
                    Create Team
                  </button>
                </form>
              </section>

              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Invite Team Member</h2>

                <form onSubmit={handleInvite} className="space-y-4">
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Email address"
                    required
                    className="w-full rounded-lg border p-3"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="member">Member</option>
                    <option value="manager">Manager</option>
                    <option value="auditor">Auditor</option>
                    <option value="owner">Owner</option>
                  </select>
                  <select
                    value={inviteTeamId}
                    onChange={(e) => setInviteTeamId(e.target.value)}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="">No specific team</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                  <button type="submit" className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700">
                    Send Invitation
                  </button>
                </form>
              </section>

              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Teams</h2>
                {teams.length === 0 ? (
                  <p className="text-gray-500">No teams created yet.</p>
                ) : (
                  teams.map((team) => (
                    <div key={team.id} className="mb-3 rounded-lg border p-4">
                      <h3 className="font-semibold">{team.name}</h3>
                      <p className="text-sm text-gray-500">{team.description}</p>
                    </div>
                  ))
                )}
              </section>

              <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold">Invitations</h2>
                {invitations.length === 0 ? (
                  <p className="text-gray-500">No invitations found.</p>
                ) : (
                  invitations.map((invitation) => (
                    <div key={invitation.id} className="mb-3 rounded-lg border p-4">
                      <p className="font-medium">{invitation.email}</p>
                      <p className="text-sm text-gray-500">
                        Role: {invitation.role} · Status: {invitation.status || "Pending"}
                      </p>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}

          {section === "settings" && (
            <section className="rounded-xl border bg-white p-5 shadow-sm">
              <h2 className="text-xl font-semibold">Workspace Settings</h2>
              <p className="mt-2 text-gray-600">
                Workspace settings are available here.
              </p>
            </section>
          )}
        </>
      )}
    </main>
  );
}
