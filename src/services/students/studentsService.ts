import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/axiosClient';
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
} from '@/types/student.type';

function normalizeStudentStatus(rawStatus: unknown): StudentStatus {
  const value = String(rawStatus ?? '')
    .trim()
    .toLowerCase();
  if ((STUDENT_STATUSES as readonly string[]).includes(value)) {
    return value as StudentStatus;
  }
  return 'calon';
}

function inferStudyMode(raw: Record<string, unknown>): StudyMode {
  const modeVal = String(raw.mode ?? raw.studyMode ?? '').toLowerCase();
  if (modeVal === 'online' || modeVal === 'offline' || modeVal === 'paket') {
    return modeVal;
  }
  const cityText = String(raw.city ?? '').toLowerCase();
  if (cityText.includes('online')) return 'online';
  return 'offline';
}

function mapStudentRecord(rawUnknown: unknown): Student {
  const raw = rawUnknown && typeof rawUnknown === 'object' ? (rawUnknown as Record<string, unknown>) : {};

  const studentId = String(raw.studentId ?? raw.student_id ?? raw.id ?? '');
  const studentCode = String(raw.studentCode ?? raw.student_code ?? studentId);
  const fullName = String(raw.fullName ?? raw.full_name ?? raw.name ?? '');
  const phone = String(raw.phone ?? '');
  const city = raw.city === null || raw.city === undefined ? null : String(raw.city);
  const age = typeof raw.age === 'number' && Number.isFinite(raw.age) ? raw.age : null;
  const highestHskCert =
    raw.highestHskCert === null || raw.highestHskCert === undefined ? null : String(raw.highestHskCert);
  const status = normalizeStudentStatus(raw.status);
  const hasPretest = Boolean(raw.hasPretest ?? raw.has_pretest ?? false);
  const recommendedHsk =
    raw.recommendedHsk === null || raw.recommendedHsk === undefined ? null : String(raw.recommendedHsk);
  const isArchived = Boolean(raw.isArchived ?? raw.is_archived ?? false);
  const notes = raw.notes === null || raw.notes === undefined ? null : String(raw.notes);

  const registeredAtRaw = String(raw.registeredAt ?? raw.registered_at ?? new Date().toISOString());
  const updatedAtRaw = String(raw.updatedAt ?? raw.updated_at ?? registeredAtRaw);

  const enrolledClasses = Array.isArray(raw.enrolledClasses ?? raw.enrollments)
    ? ((raw.enrolledClasses ?? raw.enrollments) as Student['enrolledClasses'])
    : undefined;

  const latestClassProgram =
    enrolledClasses?.[0]?.classSchedule?.program?.programName ?? (raw.program ? String(raw.program) : (city ?? '-'));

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
    pretestScore: typeof raw.pretestScore === 'number' ? raw.pretestScore : null,
    listeningScore: typeof raw.listeningScore === 'number' ? raw.listeningScore : null,
    grammarScore: typeof raw.grammarScore === 'number' ? raw.grammarScore : null,
    assessments: Array.isArray(raw.assessments) ? (raw.assessments as Student['assessments']) : undefined,
    enrolledClasses,
  };
}

function mapSummary(rawSummary: unknown): StudentStatusSummary | undefined {
  if (!rawSummary || typeof rawSummary !== 'object') return undefined;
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
  query: StudentQuery = {
    page: 1,
    pageSize: 50,
  },
): Promise<Paginated<Student>> {
  const singleStatus = Array.isArray(query.status) ? query.status[0] : query.status;

  const dataObj = await apiGet<Record<string, unknown>>('/students', {
    params: {
      search: query.search?.trim() || undefined,
      status: singleStatus || undefined,
      hasPretest: query.hasPretest !== undefined ? String(query.hasPretest) : undefined,
      isArchived: query.includeArchived === undefined ? undefined : query.includeArchived ? undefined : 'false',
      page: query.page,
      limit: query.pageSize,
    },
  });

  const rawList = Array.isArray(dataObj.students)
    ? dataObj.students
    : Array.isArray(dataObj.items)
      ? dataObj.items
      : [];

  const items = rawList.map(mapStudentRecord);

  const paginationObj =
    dataObj.pagination && typeof dataObj.pagination === 'object' ? (dataObj.pagination as Record<string, unknown>) : {};

  const page = Number(paginationObj.page ?? query.page ?? 1);
  const pageSize = Number(paginationObj.limit ?? query.pageSize ?? 50);
  const total = Number(paginationObj.totalItems ?? items.length);
  const totalPages = Number(paginationObj.totalPages ?? Math.max(1, Math.ceil(total / pageSize)));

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
  const payload = await apiGet<unknown>(`/students/${encodeURIComponent(identifier)}`);
  return mapStudentRecord(payload);
}

export async function createStudent(payload: CreateStudentPayload): Promise<Student> {
  const data = await apiPost<unknown>('/students', payload);
  return mapStudentRecord(data);
}

export async function updateStudent(studentId: string, payload: UpdateStudentPayload): Promise<Student> {
  const data = await apiPatch<unknown>(`/students/${encodeURIComponent(studentId)}`, payload);
  return mapStudentRecord(data);
}

export async function deleteStudent(studentId: string): Promise<void> {
  await apiDelete<void>(`/students/${encodeURIComponent(studentId)}`);
}

export async function getStudentFilterOptions(): Promise<StudentFilterOptions> {
  const pageData = await getStudents({
    page: 1,
    pageSize: 200,
    includeArchived: true,
  });
  const programs = Array.from(new Set(pageData.items.map((s) => s.program).filter((p) => Boolean(p) && p !== '-')));
  const levels = Array.from(new Set(pageData.items.map((s) => s.level).filter((lvl): lvl is string => Boolean(lvl))));

  return {
    programs,
    levels,
  };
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
