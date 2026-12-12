import { apiAuthService } from "@/services/auth/apiAuthService";
import { SESSION_KEY } from "@/services/auth/sessionStore";
import {
  STUDENT_STATUSES,
  type CreateStudentPayload,
  type Paginated,
  type Student,
  type StudentFilterOptions,
  type StudentQuery,
  type StudentStatus,
  type StudentStatusSummary,
  type StudyMode,
  type UpdateStudentPayload,
} from "@/types/student.type";
import type { Session } from "@/types/auth.type";

const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "";
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const cleanBase = API_BASE_URL.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl =
    cleanBase.endsWith("/api/v1") && cleanPath.startsWith("/api/v1")
      ? `${cleanBase}${cleanPath.slice("/api/v1".length)}`
      : `${cleanBase}${cleanPath}`;

  if (!params) return baseUrl;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
}

function getStoredSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

async function authorizedFetch(
  path: string,
  init: RequestInit = {},
  params?: Record<string, string | number | boolean | undefined>,
  retryOn401 = true,
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new Error("URL API backend belum dikonfigurasi.");
  }

  const session = getStoredSession();
  const token = session?.accessToken?.trim();

  if (!token) {
    throw new Error(
      "Access token tidak ditemukan di sesi login. Silakan login ulang.",
    );
  }

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(buildUrl(path, params), {
    ...init,
    headers,
  });

  if (
    response.status === 401 &&
    retryOn401 &&
    session?.refreshToken &&
    apiAuthService.refresh
  ) {
    try {
      const refreshed = await apiAuthService.refresh(session);
      const nextToken = refreshed?.accessToken?.trim();
      if (!nextToken) return response;

      const retryHeaders = new Headers(init.headers);
      retryHeaders.set("Accept", "application/json");
      if (init.body && !retryHeaders.has("Content-Type")) {
        retryHeaders.set("Content-Type", "application/json");
      }
      retryHeaders.set("Authorization", `Bearer ${nextToken}`);

      return await fetch(buildUrl(path, params), {
        ...init,
        headers: retryHeaders,
      });
    } catch {
      return response;
    }
  }

  return response;
}

function normalizeStudentStatus(rawStatus: unknown): StudentStatus {
  const value = String(rawStatus ?? "").trim().toLowerCase();
  if ((STUDENT_STATUSES as readonly string[]).includes(value)) {
    return value as StudentStatus;
  }
  return "calon";
}

function inferStudyMode(raw: Record<string, unknown>): StudyMode {
  const modeVal = String(raw.mode ?? raw.studyMode ?? "").toLowerCase();
  if (modeVal === "online" || modeVal === "offline" || modeVal === "paket") {
    return modeVal;
  }
  const cityText = String(raw.city ?? "").toLowerCase();
  if (cityText.includes("online")) return "online";
  return "offline";
}

function mapStudentRecord(rawUnknown: unknown): Student {
  const raw =
    rawUnknown && typeof rawUnknown === "object"
      ? (rawUnknown as Record<string, unknown>)
      : {};

  const studentId = String(raw.studentId ?? raw.student_id ?? raw.id ?? "");
  const studentCode = String(
    raw.studentCode ?? raw.student_code ?? studentId,
  );
  const fullName = String(raw.fullName ?? raw.full_name ?? raw.name ?? "");
  const phone = String(raw.phone ?? "");
  const city =
    raw.city === null || raw.city === undefined ? null : String(raw.city);
  const age =
    typeof raw.age === "number" && Number.isFinite(raw.age) ? raw.age : null;
  const highestHskCert =
    raw.highestHskCert === null || raw.highestHskCert === undefined
      ? null
      : String(raw.highestHskCert);
  const status = normalizeStudentStatus(raw.status);
  const hasPretest = Boolean(raw.hasPretest ?? raw.has_pretest ?? false);
  const recommendedHsk =
    raw.recommendedHsk === null || raw.recommendedHsk === undefined
      ? null
      : String(raw.recommendedHsk);
  const isArchived = Boolean(raw.isArchived ?? raw.is_archived ?? false);
  const notes =
    raw.notes === null || raw.notes === undefined ? null : String(raw.notes);

  const registeredAtRaw = String(
    raw.registeredAt ?? raw.registered_at ?? new Date().toISOString(),
  );
  const updatedAtRaw = String(
    raw.updatedAt ?? raw.updated_at ?? registeredAtRaw,
  );

  const enrolledClasses = Array.isArray(raw.enrolledClasses ?? raw.enrollments)
    ? ((raw.enrolledClasses ?? raw.enrollments) as Student["enrolledClasses"])
    : undefined;

  const latestClassProgram =
    enrolledClasses?.[0]?.classSchedule?.program?.programName ??
    (raw.program ? String(raw.program) : city ?? "-");

  return {
    id: studentId,
    studentId,
    studentCode,
    fullName,
    phone,
    city,
    age,
    highestHskCert,
    status,
    hasPretest,
    recommendedHsk,
    isArchived,
    notes,
    registeredAt: registeredAtRaw,
    updatedAt: updatedAtRaw,
    archivedAt: isArchived ? updatedAtRaw : null,
    program: latestClassProgram,
    mode: inferStudyMode(raw),
    level: recommendedHsk ?? highestHskCert,
    pretestScore: typeof raw.pretestScore === "number" ? raw.pretestScore : null,
    listeningScore:
      typeof raw.listeningScore === "number" ? raw.listeningScore : null,
    grammarScore: typeof raw.grammarScore === "number" ? raw.grammarScore : null,
    assessments: Array.isArray(raw.assessments)
      ? (raw.assessments as Student["assessments"])
      : undefined,
    enrolledClasses,
  };
}

function mapSummary(rawSummary: unknown): StudentStatusSummary | undefined {
  if (!rawSummary || typeof rawSummary !== "object") return undefined;
  const s = rawSummary as Record<string, unknown>;
  return {
    total: Number(s.total ?? 0),
    calon: Number(s.calon ?? 0),
    terdaftar: Number(s.terdaftar ?? 0),
    aktif: Number(s.aktif ?? 0),
    selesai: Number(s.selesai ?? 0),
    batal: Number(s.batal ?? 0),
  };
}

export async function getStudents(
  query: StudentQuery = { page: 1, pageSize: 50 },
): Promise<Paginated<Student>> {
  const singleStatus = Array.isArray(query.status)
    ? query.status[0]
    : query.status;

  const response = await authorizedFetch("/api/v1/students", { method: "GET" }, {
    search: query.search?.trim(),
    status: singleStatus,
    hasPretest:
      query.hasPretest !== undefined ? String(query.hasPretest) : undefined,
    isArchived:
      query.includeArchived === undefined
        ? undefined
        : query.includeArchived
          ? undefined
          : "false",
    page: query.page,
    limit: query.pageSize,
  });

  const json = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok) {
    throw new Error(
      (typeof json?.message === "string" && json.message) ||
        `Gagal memuat data siswa (HTTP ${response.status})`,
    );
  }

  const dataObj =
    json?.data && typeof json.data === "object"
      ? (json.data as Record<string, unknown>)
      : json ?? {};

  const rawList = Array.isArray(dataObj.students)
    ? dataObj.students
    : Array.isArray(dataObj.items)
      ? dataObj.items
      : Array.isArray(json?.data)
        ? (json.data as unknown[])
        : [];

  let items = rawList.map(mapStudentRecord);

  if (Array.isArray(query.status) && query.status.length > 0) {
    const allowed = new Set(query.status);
    items = items.filter((item) => allowed.has(item.status));
  }
  if (query.mode) {
    items = items.filter((item) => item.mode === query.mode);
  }
  if (query.level) {
    const lvl = query.level.toLowerCase();
    items = items.filter((item) => (item.level ?? "").toLowerCase() === lvl);
  }
  if (query.program) {
    const prog = query.program.toLowerCase();
    items = items.filter((item) => item.program.toLowerCase().includes(prog));
  }
  if (query.registeredFrom) {
    items = items.filter((item) => item.registeredAt >= query.registeredFrom!);
  }
  if (query.registeredTo) {
    items = items.filter((item) => item.registeredAt <= query.registeredTo!);
  }

  const paginationObj =
    dataObj.pagination && typeof dataObj.pagination === "object"
      ? (dataObj.pagination as Record<string, unknown>)
      : {};

  const page = Number(paginationObj.page ?? query.page ?? 1);
  const pageSize = Number(paginationObj.limit ?? query.pageSize ?? 50);
  const total = Number(paginationObj.totalItems ?? items.length);
  const totalPages = Number(
    paginationObj.totalPages ?? Math.max(1, Math.ceil(total / pageSize)),
  );

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    summary: mapSummary(dataObj.summary),
  };
}

export async function getStudentById(identifier: string): Promise<Student> {
  const response = await authorizedFetch(
    `/api/v1/students/${encodeURIComponent(identifier)}`,
    { method: "GET" },
  );

  const json = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok) {
    throw new Error(
      (typeof json?.message === "string" && json.message) ||
        `Gagal memuat detail siswa (HTTP ${response.status})`,
    );
  }

  const payload =
    json?.data && typeof json.data === "object" ? json.data : json;
  return mapStudentRecord(payload);
}

export async function createStudent(
  payload: CreateStudentPayload,
): Promise<Student> {
  const response = await authorizedFetch("/api/v1/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const json = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok) {
    throw new Error(
      (typeof json?.message === "string" && json.message) ||
        `Gagal menambah siswa (HTTP ${response.status})`,
    );
  }

  const data =
    json?.data && typeof json.data === "object" ? json.data : json;
  return mapStudentRecord(data);
}

export async function updateStudent(
  studentId: string,
  payload: UpdateStudentPayload,
): Promise<Student> {
  const response = await authorizedFetch(
    `/api/v1/students/${encodeURIComponent(studentId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );

  const json = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok) {
    throw new Error(
      (typeof json?.message === "string" && json.message) ||
        `Gagal memperbarui data siswa (HTTP ${response.status})`,
    );
  }

  const data =
    json?.data && typeof json.data === "object" ? json.data : json;
  return mapStudentRecord(data);
}

export async function deleteStudent(studentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/students/${encodeURIComponent(studentId)}`,
    { method: "DELETE" },
  );

  if (!response.ok) {
    const json = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    throw new Error(
      (typeof json?.message === "string" && json.message) ||
        `Gagal menghapus siswa (HTTP ${response.status})`,
    );
  }
}

export async function getStudentFilterOptions(): Promise<StudentFilterOptions> {
  const pageData = await getStudents({
    page: 1,
    pageSize: 200,
    includeArchived: true,
  });
  const programs = Array.from(
    new Set(
      pageData.items
        .map((s) => s.program)
        .filter((p) => Boolean(p) && p !== "-"),
    ),
  );
  const levels = Array.from(
    new Set(
      pageData.items
        .map((s) => s.level)
        .filter((lvl): lvl is string => Boolean(lvl)),
    ),
  );

  return { programs, levels };
}

export const studentsService = {
  getAll: getStudents,
  getStudents,
  getById: getStudentById,
  getStudentById,
  create: createStudent,
  createStudent,
  update: updateStudent,
  updateStudent,
  delete: deleteStudent,
  deleteStudent,
  getFilterOptions: getStudentFilterOptions,
  getStudentFilterOptions,
};