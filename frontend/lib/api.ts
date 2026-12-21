
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export type Session = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
};

export type Organization = {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "manager" | "member" | "auditor";
};

export type Project = {
  id: string;
  name: string;
  description?: string;
  status: string;
  start_date?: string;
  end_date?: string;
};

export type Task = {
  id: string;
  project_id: string;
  organization_id: string;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "review" | "completed" | "blocked";
  priority: "low" | "medium" | "high" | "urgent";
  version: number;
  due_date?: string;
};

async function handleResponse(response: Response) {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "API request failed");
  }

  return result;
}

function getAccessToken(): string {
  if (typeof window === "undefined") {
    throw new Error("Authentication is required");
  }

  const token = sessionStorage.getItem("accessToken");

  if (!token) {
    throw new Error("Please log in before continuing");
  }

  return token;
}

export async function login(
  email: string,
  password: string
): Promise<Session> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  return handleResponse(response);
}

export async function refreshSession(refreshToken: string) {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  return handleResponse(response);
}

export async function logout(refreshToken: string) {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  return handleResponse(response);
}

export async function createOrganization(data: {
  name: string;
  slug: string;
  description?: string;
}) {
  const response = await fetch(`${API_BASE_URL}/organizations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
}

export async function getOrganizations(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/organizations`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return handleResponse(response);
}

export async function getProjects(
  organizationId: string,
  accessToken: string
) {
  const response = await fetch(
    `${API_BASE_URL}/projects?organizationId=${encodeURIComponent(organizationId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  return handleResponse(response);
}

export async function createProject(data: {
  organizationId: string;
  name: string;
  description?: string;
  status?: "planned" | "active" | "on_hold" | "completed" | "cancelled";
  startDate?: string;
  endDate?: string;
  accessToken: string;
}) {
  const response = await fetch(`${API_BASE_URL}/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.accessToken}`,
    },
    body: JSON.stringify({
      organizationId: data.organizationId,
      name: data.name,
      description: data.description,
      status: data.status,
      startDate: data.startDate || undefined,
      endDate: data.endDate || undefined,
    }),
  });

  return handleResponse(response);
}

export async function getTasks(
  organizationId: string,
  projectId: string,
  accessToken: string
) {
  const params = new URLSearchParams({ organizationId, projectId });

  const response = await fetch(`${API_BASE_URL}/tasks?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return handleResponse(response);
}

export async function updateTaskStatus(data: {
  taskId: string;
  organizationId: string;
  status: Task["status"];
  expectedVersion: number;
  accessToken: string;
}) {
  const response = await fetch(
    `${API_BASE_URL}/tasks/${data.taskId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.accessToken}`,
      },
      body: JSON.stringify({
        organizationId: data.organizationId,
        status: data.status,
        expectedVersion: data.expectedVersion,
      }),
    }
  );

  return handleResponse(response);
}

export type Team = {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
};

export type Invitation = {
  id: string;
  email: string;
  role: string;
  status: string;
  expires_at: string;
};

export async function getTeams(organizationId: string, accessToken: string) {
  const response = await fetch(
    `${API_BASE_URL}/teams?organizationId=${encodeURIComponent(organizationId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  return handleResponse(response);
}

export async function createTeam(data: {
  organizationId: string;
  name: string;
  description?: string;
  accessToken: string;
}) {
  const response = await fetch(`${API_BASE_URL}/teams`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.accessToken}`,
    },
    body: JSON.stringify({
      organizationId: data.organizationId,
      name: data.name,
      description: data.description,
    }),
  });

  return handleResponse(response);
}

export async function getInvitations(
  organizationId: string,
  accessToken: string
) {
  const response = await fetch(
    `${API_BASE_URL}/invitations?organizationId=${encodeURIComponent(organizationId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  return handleResponse(response);
}

export async function createInvitation(data: {
  organizationId: string;
  teamId?: string;
  email: string;
  role: "owner" | "manager" | "member" | "auditor";
  accessToken: string;
}) {
  const response = await fetch(`${API_BASE_URL}/invitations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.accessToken}`,
    },
    body: JSON.stringify({
      organizationId: data.organizationId,
      teamId: data.teamId || undefined,
      email: data.email,
      role: data.role,
    }),
  });

  return handleResponse(response);
}

export async function createTask(data: {
  organizationId: string;
  projectId: string;
  title: string;
  description?: string;
  priority: Task["priority"];
  accessToken: string;
}) {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.accessToken}`,
    },
    body: JSON.stringify({
      organizationId: data.organizationId,
      projectId: data.projectId,
      title: data.title,
      description: data.description,
      priority: data.priority,
    }),
  });

  return handleResponse(response);
}
