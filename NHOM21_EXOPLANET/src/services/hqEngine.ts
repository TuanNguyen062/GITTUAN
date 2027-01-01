import {
  HqActorRole,
  HqAssignmentStatus,
  HqBriefReport,
  HqBriefSnapshot,
  HqHostStats,
  HqProductionProject,
  HqProposal,
  HqQueueEntry,
  HqSimState,
} from '../types/nexus';

export interface HqFloorDef {
  name: string;
  short: string;
  color: string;
  staff: string[];
  tasks: string[];
}

export const FLOORS: HqFloorDef[] = [
  {
    name: 'Lễ tân & vận hành',
    short: 'Trệt',
    color: '#57d7bc',
    staff: ['Mai', 'Hà', 'Phúc', 'Huyền'],
    tasks: ['Chuẩn bị lịch họp', 'Cập nhật hồ sơ studio', 'Tiếp nhận yêu cầu nội bộ'],
  },
  {
    name: 'Nhà ăn',
    short: 'Tầng 1',
    color: '#7ccbb0',
    staff: ['Duyên', 'Sơn', 'Yến', 'Bình'],
    tasks: ['Chuẩn bị suất ăn', 'Bổ sung khay và dụng cụ', 'Vệ sinh khu ăn uống'],
  },
  {
    name: 'Thiết kế game',
    short: 'Tầng 2',
    color: '#eba668',
    staff: ['Linh', 'Vy', 'Kiên', 'Nhi'],
    tasks: ['Phác thảo màn chơi', 'Cân bằng chỉ số nhân vật', 'Cập nhật tài liệu thiết kế'],
  },
  {
    name: 'Mỹ thuật & âm thanh',
    short: 'Tầng 3',
    color: '#ca9fec',
    staff: ['Thảo', 'Quân', 'My', 'Duy'],
    tasks: ['Dựng mô hình nhân vật', 'Chỉnh hoạt ảnh', 'Thu âm hiệu ứng môi trường'],
  },
  {
    name: 'Lập trình',
    short: 'Tầng 4',
    color: '#72bafa',
    staff: ['Nam', 'Tùng', 'Hải', 'Dũng'],
    tasks: ['Tích hợp tài nguyên', 'Tối ưu tốc độ khung hình', 'Sửa lỗi điều khiển'],
  },
  {
    name: 'Kiểm thử & phát hành',
    short: 'Tầng 5',
    color: '#d8df81',
    staff: ['An', 'Minh', 'Lan', 'Bảo'],
    tasks: ['Kiểm thử bản dựng', 'Xác nhận lỗi đã sửa', 'Chuẩn bị ghi chú cập nhật'],
  },
  {
    name: 'Ban giám đốc',
    short: 'Tầng 6',
    color: '#f5cd82',
    staff: ['Ngọc', 'Khang', 'Trâm', 'Đào Anh Tuấn · Giám đốc'],
    tasks: ['Duyệt kế hoạch phát hành', 'Rà soát ngân sách', 'Điều phối dự án'],
  },
];

export const STAFF = FLOORS.flatMap((f, floor) =>
  f.staff.map((name, seat) => ({ name, floor, seat }))
);

export const DIRECTOR_FLOOR = FLOORS.length - 1;

export const PROPOSAL_TYPES = [
  'Dự án game',
  'Ngân sách',
  'Kế hoạch phát hành',
  'Mua thiết bị',
];

export const DECISION_LABELS: Record<string, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  revision: 'Cần chỉnh sửa',
  rejected: 'Từ chối',
};

export const ASSIGNMENT_LABELS: Record<string, string> = {
  queued: 'Chờ xử lý',
  active: 'Đang làm',
  done: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export const PRODUCTION_STAGES: Array<[string, number]> = [
  ['Thiết kế', 2],
  ['Mỹ thuật', 3],
  ['Lập trình', 4],
  ['Kiểm thử', 5],
  ['Duyệt phát hành', 5],
];

export const INITIAL_SAMPLES: Array<Omit<HqProposal, 'status'>> = [
  {
    id: 1,
    type: 0,
    team: 2,
    title: 'Project Ember',
    detail:
      'Làm bản mẫu game hành động trong 4 tuần. Nhóm thiết kế dựng màn hướng dẫn và một trận đánh trùm để trình bản chơi thử.',
  },
  {
    id: 2,
    type: 1,
    team: 3,
    title: 'Ngân sách thu âm Project Aurora',
    detail:
      'Đề xuất 18 triệu đồng cho hai buổi thu thoại, hiệu ứng chiến đấu và bản phối nhạc màn mở đầu.',
  },
  {
    id: 3,
    type: 2,
    team: 5,
    title: 'Mở đợt chơi thử Project Aurora',
    detail:
      'Mời 100 người chơi thử trong 7 ngày. Nhóm kiểm thử xác nhận lỗi nghiêm trọng đã được xử lý trước khi phát hành bản dựng.',
  },
  {
    id: 4,
    type: 3,
    team: 4,
    title: 'Máy kiểm thử cấu hình thấp',
    detail: 'Mua hai máy để kiểm tra tốc độ khung hình trên cấu hình phổ thông.',
  },
];

const HQ_STATE_KEY = 'nexus-unified-hq-state-v1';
const HQ_BRIEF_KEY = 'nexus-unified-hq-brief-v1';

export function taskTitle(entry: string | HqQueueEntry | null | undefined): string {
  if (!entry) return '';
  return typeof entry === 'string' ? entry : entry.title || '';
}

export function createFreshHqState(name = 'Project Aurora'): HqSimState {
  return {
    name,
    auto: true,
    paused: false,
    people: STAFF.map(() => ({ queue: [], job: null, done: 0 })),
    events: [],
    assignments: [],
    production: [],
    proposals: INITIAL_SAMPLES.map((item) => ({ ...item, status: 'pending' })),
    reviewHistory: [],
    cursor: 0,
  };
}

export function normalizeHqState(raw: Partial<HqSimState> | null | undefined): HqSimState {
  if (!raw || !Array.isArray(raw.people) || raw.people.length !== STAFF.length) {
    const fresh = createFreshHqState('Project Aurora');
    startHqProduction(fresh, fresh.name);
    appendHqEvent(fresh, 'Trụ sở Nexus bắt đầu ca làm việc.');
    return fresh;
  }

  return {
    name: raw.name || 'Project Aurora',
    auto: raw.auto ?? true,
    paused: Boolean(raw.paused),
    pausedAt: raw.pausedAt,
    nextAuto: raw.nextAuto,
    people: raw.people.map((p) => ({
      queue: Array.isArray(p?.queue) ? p.queue : [],
      job: p?.job ?? null,
      done: Number(p?.done ?? 0),
    })),
    events: Array.isArray(raw.events) ? raw.events : [],
    assignments: Array.isArray(raw.assignments) ? raw.assignments : [],
    production: Array.isArray(raw.production) ? raw.production : [],
    proposals:
      Array.isArray(raw.proposals) && raw.proposals.length > 0
        ? raw.proposals
        : INITIAL_SAMPLES.map((item) => ({ ...item, status: 'pending' })),
    reviewHistory: Array.isArray(raw.reviewHistory) ? raw.reviewHistory : [],
    cursor: Number(raw.cursor ?? 0),
  };
}

export function loadHqState(): { version: number; state: HqSimState } {
  try {
    const raw = window.localStorage.getItem(HQ_STATE_KEY);
    if (!raw) {
      const initial = normalizeHqState(null);
      saveHqState(1, initial);
      return { version: 1, state: initial };
    }
    const parsed = JSON.parse(raw) as { version?: number; state?: Partial<HqSimState> };
    const state = normalizeHqState(parsed.state);
    return { version: parsed.version || 1, state };
  } catch {
    return { version: 1, state: normalizeHqState(null) };
  }
}

export function saveHqState(version: number, state: HqSimState): void {
  try {
    window.localStorage.setItem(HQ_STATE_KEY, JSON.stringify({ version, state }));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchHqStateFromServer(): Promise<{
  version: number;
  state: HqSimState | null;
} | null> {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      version?: number;
      state?: Partial<HqSimState> | null;
    };
    const version =
      typeof data.version === 'number' && Number.isInteger(data.version) && data.version >= 0
        ? data.version
        : 0;
    const state =
      data.state && Array.isArray(data.state.people) && data.state.people.length === STAFF.length
        ? normalizeHqState(data.state)
        : null;
    return { version, state };
  } catch {
    return null;
  }
}

export async function pushHqStateToServer(
  version: number,
  state: HqSimState
): Promise<
  | { ok: true; version: number }
  | { ok: false; conflict: true; version: number; state: HqSimState }
  | { ok: false; conflict: false }
> {
  try {
    const res = await fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, state }),
    });
    if (res.status === 409) {
      const data = (await res.json()) as {
        version?: number;
        state?: Partial<HqSimState> | null;
      };
      const serverVersion = typeof data.version === 'number' ? data.version : version;
      return {
        ok: false,
        conflict: true,
        version: serverVersion,
        state: normalizeHqState(data.state),
      };
    }
    if (!res.ok) return { ok: false, conflict: false };
    const data = (await res.json()) as { version?: number };
    return {
      ok: true,
      version: typeof data.version === 'number' ? data.version : version + 1,
    };
  } catch {
    return { ok: false, conflict: false };
  }
}

export async function fetchHqHostStats(): Promise<HqHostStats | null> {
  try {
    const res = await fetch('/api/host', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<HqHostStats>;
    if (typeof data.cpu !== 'number' || typeof data.ram !== 'string') return null;
    return {
      cpu: data.cpu,
      ram: data.ram,
      disk: typeof data.disk === 'string' ? data.disk : 'N/A',
      gpu: typeof data.gpu === 'string' ? data.gpu : 'N/A',
    };
  } catch {
    return null;
  }
}

export async function askHqServerAi(
  question: string,
  studio: HqSimState
): Promise<{ answer?: string; error?: string }> {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, studio }),
      signal: AbortSignal.timeout(25000),
    });
    const data = (await res.json()) as { answer?: string; error?: string; fallback?: boolean };
    if (!res.ok || data.fallback || (!data.answer && data.error)) {
      return { error: data.error || `Lỗi máy chủ (${res.status}).` };
    }
    return { answer: data.answer || 'Không có câu trả lời văn bản.' };
  } catch {
    return { error: 'Không kết nối được máy chủ AI Nexus hoặc hết thời gian chờ.' };
  }
}

export function loadHqBriefData(): {
  history: HqBriefReport[];
  snapshots: HqBriefSnapshot[];
} {
  try {
    const raw = window.localStorage.getItem(HQ_BRIEF_KEY);
    if (!raw) return { history: [], snapshots: [] };
    const parsed = JSON.parse(raw) as {
      history?: HqBriefReport[];
      snapshots?: HqBriefSnapshot[];
    };
    return {
      history: Array.isArray(parsed.history) ? parsed.history : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    };
  } catch {
    return { history: [], snapshots: [] };
  }
}

export function saveHqBriefData(
  history: HqBriefReport[],
  snapshots: HqBriefSnapshot[]
): void {
  try {
    window.localStorage.setItem(
      HQ_BRIEF_KEY,
      JSON.stringify({
        history: history.slice(0, 60),
        snapshots: snapshots.slice(-3000),
      })
    );
  } catch {
    // ignore
  }
}

export function appendHqEvent(sim: HqSimState, message: string): void {
  const time = new Date().toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  sim.events.unshift([time, message]);
  if (sim.events.length > 300) {
    sim.events = sim.events.slice(0, 300);
  }
}

export function queueHqAssignment(
  sim: HqSimState,
  person: number,
  title: string,
  priority: 'Bình thường' | 'Gấp' = 'Bình thường',
  deadline = ''
): number {
  const id = Math.max(0, ...sim.assignments.map((a) => a.id || 0)) + 1;
  sim.assignments.unshift({ id, person, title, priority, deadline, status: 'queued' });
  const queue = sim.people[person].queue;
  const entry: HqQueueEntry = { title, assignmentId: id, priority };
  if (priority === 'Gấp') {
    const afterUrgent = queue.findIndex(
      (task) => typeof task === 'string' || task.priority !== 'Gấp'
    );
    queue.splice(afterUrgent < 0 ? queue.length : afterUrgent, 0, entry);
  } else {
    queue.push(entry);
  }
  return id;
}

export function dispatchHqPhase(sim: HqSimState, project: HqProductionProject): void {
  const [label, t] = PRODUCTION_STAGES[project.stage];
  const first = t * 4;
  const workload = (i: number) => sim.people[i].queue.length + Number(Boolean(sim.people[i].job));
  const workerIdx = [first, first + 1, first + 2, first + 3].reduce(
    (best, i) => (workload(i) < workload(best) ? i : best),
    first
  );
  project.assignmentId = queueHqAssignment(sim, workerIdx, `${label} · ${project.title}`);
  appendHqEvent(sim, `${FLOORS[t].name} nhận bàn giao · ${project.title}`);
}

export function startHqProduction(sim: HqSimState, title: string): number {
  const id = Math.max(0, ...sim.production.map((p) => p.id || 0)) + 1;
  const project: HqProductionProject = { id, title, stage: 0 };
  sim.production.unshift(project);
  dispatchHqPhase(sim, project);
  return id;
}

export function advanceHqProduction(sim: HqSimState, assignmentId: number): void {
  const project = sim.production.find((p) => p.assignmentId === assignmentId);
  if (!project) return;
  project.assignmentId = null;
  project.stage++;
  if (project.stage < 4) {
    dispatchHqPhase(sim, project);
    return;
  }
  const releaseId = Math.max(0, ...sim.proposals.map((item) => item.id)) + 1;
  project.releaseId = releaseId;
  sim.proposals.unshift({
    id: releaseId,
    type: 2,
    team: 5,
    title: `${project.title} · Phát hành`,
    detail:
      'Phòng kiểm thử đã hoàn thành lượt kiểm tra bản dựng và trình duyệt quyết định phát hành.',
    releaseProject: project.id,
    status: 'pending',
  });
  appendHqEvent(sim, `Kiểm thử trình hồ sơ phát hành · ${project.title}`);
}

export function setHqAssignmentStatus(
  sim: HqSimState,
  id: number | undefined | null,
  status: HqAssignmentStatus
): void {
  if (id === undefined || id === null) return;
  const item = sim.assignments.find((task) => task.id === id);
  if (item) {
    item.status = status;
    if (status === 'done') {
      advanceHqProduction(sim, id);
    }
  }
}

export function tickHqSim(sim: HqSimState): boolean {
  if (sim.paused) return false;
  const now = Date.now();
  let changed = false;

  sim.people.forEach((p, i) => {
    if (p.job && p.job.end <= now) {
      setHqAssignmentStatus(sim, p.job.assignmentId, 'done');
      p.done++;
      appendHqEvent(sim, `${STAFF[i].name} hoàn thành ${p.job.title}`);
      p.job = null;
      changed = true;
    }
    if (!p.job && p.queue.length) {
      const next = p.queue.shift();
      const title = taskTitle(next);
      const assignmentId = typeof next === 'string' ? undefined : next?.assignmentId;
      p.job = {
        title,
        assignmentId,
        start: now,
        end: now + 20000 + ((i * 7) % 11) * 1000,
      };
      setHqAssignmentStatus(sim, assignmentId, 'active');
      changed = true;
    }
  });

  const active = sim.people.filter((p) => p.job).length;
  if (sim.auto && active < STAFF.length && now >= (sim.nextAuto || 0)) {
    for (let j = 0; j < FLOORS.length; j++) {
      const floor = (sim.cursor + j) % FLOORS.length;
      const i = STAFF.findIndex(
        (s, k) =>
          s.floor === floor && !sim.people[k].job && !sim.people[k].queue.length
      );
      if (i < 0) continue;
      const choices = FLOORS[floor].tasks;
      const title = choices[(sim.people[i].done + STAFF[i].seat) % choices.length];
      sim.people[i].job = {
        title,
        start: now,
        end: now + 20000 + ((i * 7) % 11) * 1000,
      };
      sim.cursor = (floor + 1) % FLOORS.length;
      sim.nextAuto = now + 750;
      changed = true;
      break;
    }
  }

  return changed;
}

const vnFormat = (t: number) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(t);

const vnDay = (t: number) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(t);

export function collectHqMetrics(sim: HqSimState) {
  const now = Date.now();
  const departments = FLOORS.map((f, i) => {
    const p = sim.people.filter((_, j) => STAFF[j].floor === i);
    return {
      name: f.name,
      working: p.filter((x) => x.job).length,
      waiting: p.reduce((s, x) => s + x.queue.length, 0),
      done: p.reduce((s, x) => s + x.done, 0),
    };
  });

  const tasks = sim.assignments || [];
  const pending = sim.proposals.filter((x) => x.status === 'pending');
  const overdue = tasks.filter(
    (x) =>
      x.deadline &&
      x.deadline < vnDay(now) &&
      (x.status === 'active' || x.status === 'queued')
  );

  const alerts: Array<{ p: string; msg: string }> = [];
  for (const x of overdue) {
    alerts.push({
      p: x.priority === 'Gấp' ? 'Khẩn cấp' : 'Cảnh báo',
      msg: `Quá hạn: ${x.title} · ${STAFF[x.person]?.name || ''}`,
    });
  }
  for (const x of pending) {
    alerts.push({ p: 'Cảnh báo', msg: `Chờ duyệt: ${x.title}` });
  }
  if (sim.paused) {
    alerts.push({ p: 'Cảnh báo', msg: 'Ca làm việc đang tạm dừng' });
  }

  const sum = (k: 'working' | 'waiting' | 'done') =>
    departments.reduce((s, d) => s + d[k], 0);

  return {
    now,
    departments,
    alerts,
    working: sum('working'),
    waiting: sum('waiting'),
    done: sum('done'),
    pending: pending.length,
    overdue: overdue.length,
  };
}

export function formatHqDelta(
  metrics: ReturnType<typeof collectHqMetrics>,
  snapshots: HqBriefSnapshot[]
): string {
  const target = metrics.now - 86400000;
  const old = snapshots.reduce<HqBriefSnapshot | null>(
    (a, b) =>
      !a || Math.abs(b.now - target) < Math.abs(a.now - target) ? b : a,
    null
  );
  if (!old || Math.abs(old.now - target) > 300000) {
    return 'Chưa đủ dữ liệu lịch sử 24 giờ.';
  }
  const diff = (k: 'working' | 'waiting' | 'done') => {
    const n = metrics[k] - old[k];
    return `${n > 0 ? '+' : ''}${n}`;
  };
  return `So với ${vnFormat(old.now)}: đang làm ${diff('working')} | việc chờ ${diff('waiting')} | hoàn thành ${diff('done')}`;
}

export const QUICK_COMMANDS = [
  'xem cảnh báo',
  'xem phòng ban',
  'xem nhân viên',
  'xem dự án',
  'xem hồ sơ',
  'xem việc quá hạn',
  'báo cáo 24h',
  'xem công việc',
] as const;

export function buildExecutiveReport(
  sim: HqSimState,
  role: HqActorRole,
  snapshots: HqBriefSnapshot[],
  hostSummary?: string
): string {
  const s = collectHqMetrics(sim);
  const verdict = s.alerts.some((x) => x.p === 'Khẩn cấp')
    ? 'KHẨN CẤP'
    : s.alerts.length
      ? 'CẢNH BÁO'
      : 'BÌNH THƯỜNG';
  const deptText = s.departments
    .map((d) => `${d.name}: ${d.working} đang làm | ${d.waiting} chờ | ${d.done} hoàn thành`)
    .join('\n');
  const alertsText = s.alerts.length
    ? s.alerts.map((x) => `[${x.p}] ${x.msg}`).join('\n')
    : 'Không có cảnh báo theo quy tắc hiện tại.';

  return [
    '1. NEXUS | BÁO CÁO ĐIỀU HÀNH HÀNG NGÀY',
    `Người nhận: ${role} | Tạo lúc: ${vnFormat(s.now)} (ICT)`,
    `Kỳ tham chiếu: ${vnFormat(s.now - 86400000)} → ${vnFormat(s.now)}`,
    '',
    `2. ĐÁNH GIÁ CHUNG: ${verdict}`,
    `${s.working}/${STAFF.length} nhân viên đang làm | ${s.alerts.length} cảnh báo`,
    '',
    '3. TÌNH TRẠNG PHÒNG BAN',
    deptText,
    '',
    '4. THAY ĐỔI 24 GIỜ & VẬN HÀNH',
    formatHqDelta(s, snapshots),
    `Hồ sơ chờ: ${s.pending} | Việc quá hạn: ${s.overdue}`,
    ...(hostSummary ? [`Máy chạy Nexus: ${hostSummary}`] : []),
    '',
    '5. VIỆC CẦN XỬ LÝ',
    alertsText,
    '',
    '6. LỆNH TRUY VẤN NHANH',
    QUICK_COMMANDS.join(' | '),
    '— Trợ lý Nexus',
  ].join('\n');
}

export function answerStudioAssistant(
  question: string,
  sim: HqSimState,
  snapshots: HqBriefSnapshot[]
): string {
  const q = question.trim().toLowerCase();
  const s = collectHqMetrics(sim);

  if (q === 'xem cảnh báo') {
    return s.alerts.length
      ? s.alerts.map((x) => `[${x.p}] ${x.msg}`).join('\n')
      : 'Không có cảnh báo theo quy tắc hiện tại.';
  }
  if (q === 'xem phòng ban') {
    return s.departments
      .map((d) => `${d.name}: ${d.working} đang làm | ${d.waiting} chờ | ${d.done} hoàn thành`)
      .join('\n');
  }
  if (q === 'xem nhân viên') {
    return STAFF.map(
      (x, i) =>
        `${x.name} (${FLOORS[x.floor].short}) · ${
          sim.people[i].job
            ? `Đang làm: ${sim.people[i].job?.title}`
            : sim.people[i].queue.length
              ? `Chờ xử lý (${sim.people[i].queue.length})`
              : 'Sẵn sàng'
        }`
    ).join('\n');
  }
  if (q === 'xem dự án') {
    return (
      sim.production
        .map(
          (p) =>
            `${p.title} · ${PRODUCTION_STAGES[p.stage]?.[0] || 'Đã duyệt phát hành'}`
        )
        .join('\n') || sim.name
    );
  }
  if (q === 'xem hồ sơ') {
    return sim.proposals
      .map((x) => `${x.title} · ${DECISION_LABELS[x.status] || x.status}`)
      .join('\n');
  }
  if (q === 'xem việc quá hạn') {
    const overdue = s.alerts.filter((x) => x.msg.startsWith('Quá hạn:'));
    return overdue.length
      ? overdue.map((x) => `[${x.p}] ${x.msg}`).join('\n')
      : 'Không có công việc quá hạn.';
  }
  if (q === 'báo cáo 24h') {
    return formatHqDelta(s, snapshots);
  }
  if (q === 'xem công việc') {
    return `Đang làm: ${s.working} | Chờ xử lý: ${s.waiting} | Hoàn thành: ${s.done}`;
  }

  // Natural language assistant fallback (ported from server.py local_ai_answer)
  const pendingProps = sim.proposals.filter((p) => p.status === 'pending');
  const urgentTasks = sim.assignments.filter(
    (a) => a.priority === 'Gấp' && (a.status === 'queued' || a.status === 'active')
  );
  const lines = ['[Trợ lý cục bộ Nexus · Không cần API key]'];

  if (/(cảnh báo|gấp|ưu tiên|hạn|chờ|hồ sơ|duyệt)/.test(q)) {
    lines.push(
      `• Hồ sơ đang chờ duyệt (${pendingProps.length}): ` +
        (pendingProps.map((p) => `${p.title} (${FLOORS[p.team]?.name || ''})`).join('; ') ||
          'Không có')
    );
    lines.push(
      `• Nhiệm vụ GẤP đang mở (${urgentTasks.length}): ` +
        (urgentTasks
          .map((a) => `${a.title} - ${STAFF[a.person]?.name || ''}`)
          .join('; ') || 'Không có')
    );
  } else if (/(dự án|tiến độ|giai đoạn|sản xuất)/.test(q)) {
    lines.push(
      '• Dự án hiện tại: ' +
        (sim.production
          .map(
            (p) =>
              `${p.title} (${PRODUCTION_STAGES[p.stage]?.[0] || 'Đã duyệt phát hành'})`
          )
          .join('; ') || 'Chưa có dự án')
    );
  } else {
    lines.push(
      `• Nhân sự: ${s.working}/${STAFF.length} đang làm việc | ${s.waiting} việc chờ | ${s.done} việc hoàn thành.`
    );
    lines.push(
      '• Dự án: ' +
        (sim.production
          .map(
            (p) =>
              `${p.title} [${PRODUCTION_STAGES[p.stage]?.[0] || 'Đã duyệt phát hành'}]`
          )
          .join('; ') || 'Chưa có')
    );
    lines.push(`• Hồ sơ chờ duyệt: ${pendingProps.length} | Việc gấp: ${urgentTasks.length}.`);
  }
  return lines.join('\n');
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function exportHqCsv(sim: HqSimState): void {
  const rows: Array<Array<string | number>> = [
    [
      'Loại bản ghi',
      'Nhân viên',
      'Phòng ban',
      'Công việc đang làm',
      'Công việc đang chờ',
      'Số việc hoàn thành',
      'Tên hồ sơ',
      'Trạng thái hồ sơ',
      'Ý kiến',
      'Thời gian',
    ],
  ];

  STAFF.forEach((person, index) => {
    const data = sim.people[index];
    rows.push([
      'Nhân viên',
      person.name,
      FLOORS[person.floor].name,
      data.job?.title || '',
      data.queue.map(taskTitle).join(' | '),
      data.done,
      '',
      '',
      '',
      '',
    ]);
  });

  sim.proposals.forEach((item) => {
    rows.push([
      'Hồ sơ',
      '',
      '',
      '',
      '',
      '',
      item.title,
      DECISION_LABELS[item.status] || item.status,
      item.note || '',
      item.decidedAt ? new Date(item.decidedAt).toLocaleString('vi-VN') : '',
    ]);
  });

  const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Bao_cao_Nexus_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
