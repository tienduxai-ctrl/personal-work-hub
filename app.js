const storeKey = 'personal-work-hub-v1';
const syncUrlKey = 'personal-work-hub-sync-url';
const todayISO = new Date().toISOString().slice(0, 10);

const starterData = {
  updatedAt: new Date().toISOString(),
  projects: [
    { id: crypto.randomUUID(), title: 'Ra mat website ca nhan', description: 'Chuan bi noi dung, hinh anh, danh sach dich vu va lich dang bai.', progress: 35 },
    { id: crypto.randomUUID(), title: 'Ke hoach kinh doanh Q2', description: 'Gom cac dau viec ve san pham, khach hang, doanh thu va van hanh.', progress: 20 }
  ],
  goals: [
    { id: crypto.randomUUID(), title: 'Hoan thanh 3 du an quan trong', description: 'Tap trung vao viec co tac dong lon nhat trong 60 ngay toi.', progress: 40 },
    { id: crypto.randomUUID(), title: 'Giam viec ton dong', description: 'Moi ngay xu ly it nhat 2 viec cu truoc khi them viec moi.', progress: 55 }
  ],
  tasks: []
};

starterData.tasks = [
  { id: crypto.randomUUID(), title: 'Lap danh sach hang muc can lam', description: 'Chia tung du an thanh cac viec nho co han ro rang.', projectId: starterData.projects[0].id, priority: 'high', due: todayISO, status: 'todo' },
  { id: crypto.randomUUID(), title: 'Chon muc tieu uu tien trong tuan', description: 'Giu toi da 3 muc tieu chinh de tranh bi dan trai.', projectId: starterData.projects[1].id, priority: 'medium', due: todayISO, status: 'doing' },
  { id: crypto.randomUUID(), title: 'Tong hop tai lieu hien co', description: 'Luu lai file, link va ghi chu lien quan den tung du an.', projectId: starterData.projects[0].id, priority: 'low', due: '', status: 'done' }
];

let data = loadData();
let currentFilter = 'all';

const dialog = document.querySelector('#itemDialog');
const form = document.querySelector('#itemForm');
const typeInput = document.querySelector('#itemType');
const titleInput = document.querySelector('#titleInput');
const descriptionInput = document.querySelector('#descriptionInput');
const projectInput = document.querySelector('#projectInput');
const priorityInput = document.querySelector('#priorityInput');
const dueInput = document.querySelector('#dueInput');
const statusInput = document.querySelector('#statusInput');
const progressInput = document.querySelector('#progressInput');
const syncUrlInput = document.querySelector('#syncUrlInput');
const syncStatus = document.querySelector('#syncStatus');

syncUrlInput.value = localStorage.getItem(syncUrlKey) || '';

function loadData() {
  const saved = localStorage.getItem(storeKey);
  if (!saved) return starterData;
  try {
    const parsed = JSON.parse(saved);
    return { updatedAt: new Date().toISOString(), projects: [], goals: [], tasks: [], ...parsed };
  } catch {
    return starterData;
  }
}

function saveData(options = {}) {
  if (options.touch !== false) {
    data.updatedAt = new Date().toISOString();
  }
  localStorage.setItem(storeKey, JSON.stringify(data));
}

function setSyncStatus(message) {
  syncStatus.textContent = message;
}

function escapeHTML(value) {
  return String(value || '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}

function getProjectTitle(projectId) {
  return data.projects.find(project => project.id === projectId)?.title || 'Khong gan du an';
}

function priorityLabel(priority) {
  return { high: 'Cao', medium: 'Vua', low: 'Thap' }[priority] || 'Vua';
}

function statusLabel(status) {
  return { todo: 'Can lam', doing: 'Dang lam', done: 'Xong' }[status] || status;
}

function render() {
  renderStats();
  renderProjects();
  renderGoals();
  renderTasks();
  syncProjectOptions();
}

function renderStats() {
  document.querySelector('#openProjects').textContent = data.projects.length;
  document.querySelector('#todoTasks').textContent = data.tasks.filter(task => task.status === 'todo').length;
  document.querySelector('#activeTasks').textContent = data.tasks.filter(task => task.status === 'doing').length;
  document.querySelector('#doneTasks').textContent = data.tasks.filter(task => task.status === 'done').length;
}

function renderProjects() {
  const list = document.querySelector('#projectList');
  if (!data.projects.length) {
    list.innerHTML = '<div class="empty-state">Chua co du an nao.</div>';
    return;
  }
  list.innerHTML = data.projects.map(project => {
    const relatedTasks = data.tasks.filter(task => task.projectId === project.id);
    const done = relatedTasks.filter(task => task.status === 'done').length;
    return `
      <article class="project-card">
        <div class="card-top">
          <div>
            <h3 class="card-title">${escapeHTML(project.title)}</h3>
            <p class="card-desc">${escapeHTML(project.description)}</p>
          </div>
          <div class="card-actions">
            <button class="small-action" data-delete-project="${project.id}" type="button">Xoa</button>
          </div>
        </div>
        <div class="progress-track"><div class="progress-bar" style="width: ${Number(project.progress) || 0}%"></div></div>
        <div class="meta-row"><span>${project.progress || 0}% tien do</span><span>${done}/${relatedTasks.length} viec xong</span></div>
      </article>`;
  }).join('');
}

function renderGoals() {
  const list = document.querySelector('#goalList');
  if (!data.goals.length) {
    list.innerHTML = '<div class="empty-state">Chua co muc tieu nao.</div>';
    return;
  }
  list.innerHTML = data.goals.map(goal => `
    <article class="goal-card">
      <div class="card-top">
        <div>
          <h3 class="card-title">${escapeHTML(goal.title)}</h3>
          <p class="card-desc">${escapeHTML(goal.description)}</p>
        </div>
        <button class="small-action" data-delete-goal="${goal.id}" type="button">Xoa</button>
      </div>
      <div class="progress-track"><div class="progress-bar" style="width: ${Number(goal.progress) || 0}%"></div></div>
      <div class="meta-row"><span>${goal.progress || 0}% tien do</span></div>
    </article>`).join('');
}

function filteredTasks() {
  return data.tasks.filter(task => {
    if (currentFilter === 'high') return task.priority === 'high';
    if (currentFilter === 'today') return task.due === todayISO;
    return true;
  });
}

function renderTasks() {
  const board = document.querySelector('#taskBoard');
  const columns = [
    ['todo', 'Can lam'],
    ['doing', 'Dang lam'],
    ['done', 'Hoan thanh']
  ];
  const tasks = filteredTasks();
  board.innerHTML = columns.map(([status, label]) => {
    const items = tasks.filter(task => task.status === status);
    return `
      <section class="task-column">
        <h3 class="column-title"><span>${label}</span><span>${items.length}</span></h3>
        <div class="task-stack">
          ${items.length ? items.map(taskCard).join('') : '<div class="empty-state">Trong</div>'}
        </div>
      </section>`;
  }).join('');
}

function taskCard(task) {
  return `
    <article class="task-card">
      <div class="card-top">
        <div>
          <h4 class="card-title">${escapeHTML(task.title)}</h4>
          <p>${escapeHTML(task.description)}</p>
        </div>
        <button class="small-action" data-delete-task="${task.id}" type="button">Xoa</button>
      </div>
      <div class="meta-row">
        <span class="badge ${task.priority}">${priorityLabel(task.priority)}</span>
        <span class="badge">${escapeHTML(getProjectTitle(task.projectId))}</span>
        ${task.due ? `<span class="badge">Han ${task.due}</span>` : ''}
      </div>
      <div class="meta-row">
        ${['todo', 'doing', 'done'].map(status => `<button class="small-action" data-move-task="${task.id}" data-status="${status}" type="button">${statusLabel(status)}</button>`).join('')}
      </div>
    </article>`;
}

function syncProjectOptions() {
  const options = ['<option value="">Khong gan du an</option>'].concat(
    data.projects.map(project => `<option value="${project.id}">${escapeHTML(project.title)}</option>`)
  );
  projectInput.innerHTML = options.join('');
}

function openDialog(type) {
  typeInput.value = type;
  form.reset();
  progressInput.value = type === 'goal' ? '25' : '20';
  document.querySelector('#dialogTitle').textContent = type === 'task' ? 'Them cong viec' : type === 'project' ? 'Them du an' : 'Them muc tieu';
  document.querySelectorAll('.task-only').forEach(node => node.classList.toggle('hidden', type !== 'task'));
  document.querySelectorAll('.progress-only').forEach(node => node.classList.toggle('hidden', type === 'task'));
  dueInput.value = type === 'task' ? todayISO : '';
  dialog.showModal();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (event.submitter?.value === 'cancel') {
    dialog.close();
    return;
  }

  const item = {
    id: crypto.randomUUID(),
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim()
  };
  if (!item.title) return;

  if (typeInput.value === 'task') {
    data.tasks.unshift({ ...item, projectId: projectInput.value, priority: priorityInput.value, due: dueInput.value, status: statusInput.value });
  }
  if (typeInput.value === 'project') {
    data.projects.unshift({ ...item, progress: Number(progressInput.value) });
  }
  if (typeInput.value === 'goal') {
    data.goals.unshift({ ...item, progress: Number(progressInput.value) });
  }

  saveData();
  render();
  dialog.close();
});

document.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.id === 'quickAddBtn') openDialog('task');
  if (target.id === 'addProjectBtn') openDialog('project');
  if (target.id === 'addGoalBtn') openDialog('goal');
  if (target.id === 'exportBtn') exportData();
  if (target.id === 'saveSyncUrlBtn') saveSyncUrl();
  if (target.id === 'pullSyncBtn') pullFromCloud();
  if (target.id === 'pushSyncBtn') pushToCloud();

  const filter = target.dataset.filter;
  if (filter) {
    currentFilter = filter;
    document.querySelectorAll('.filter').forEach(button => button.classList.toggle('active', button.dataset.filter === filter));
    renderTasks();
  }

  const taskToDelete = target.dataset.deleteTask;
  if (taskToDelete) {
    data.tasks = data.tasks.filter(task => task.id !== taskToDelete);
    saveData();
    render();
  }

  const projectToDelete = target.dataset.deleteProject;
  if (projectToDelete) {
    data.projects = data.projects.filter(project => project.id !== projectToDelete);
    data.tasks = data.tasks.map(task => task.projectId === projectToDelete ? { ...task, projectId: '' } : task);
    saveData();
    render();
  }

  const goalToDelete = target.dataset.deleteGoal;
  if (goalToDelete) {
    data.goals = data.goals.filter(goal => goal.id !== goalToDelete);
    saveData();
    render();
  }

  const moveTask = target.dataset.moveTask;
  if (moveTask) {
    data.tasks = data.tasks.map(task => task.id === moveTask ? { ...task, status: target.dataset.status } : task);
    saveData();
    render();
  }
});

function exportData() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `personal-work-hub-${todayISO}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function saveSyncUrl() {
  const url = syncUrlInput.value.trim();
  if (!url) {
    localStorage.removeItem(syncUrlKey);
    setSyncStatus('Da xoa URL dong bo.');
    return;
  }
  localStorage.setItem(syncUrlKey, url);
  setSyncStatus('Da luu URL dong bo.');
}

function getSyncUrl() {
  return syncUrlInput.value.trim() || localStorage.getItem(syncUrlKey) || '';
}

async function requestCloud(payload) {
  const url = getSyncUrl();
  if (!url) {
    setSyncStatus('Hay dan URL Apps Script truoc.');
    throw new Error('Missing sync URL');
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || 'Sync failed');
  }
  return result;
}

async function pushToCloud() {
  try {
    saveSyncUrl();
    setSyncStatus('Dang day du lieu len Google Sheets...');
    const result = await requestCloud({ action: 'save', data });
    setSyncStatus(`Da day len luc ${new Date(result.updatedAt).toLocaleString('vi-VN')}.`);
  } catch (error) {
    setSyncStatus(`Loi day len: ${error.message}`);
  }
}

async function pullFromCloud() {
  try {
    saveSyncUrl();
    setSyncStatus('Dang tai du lieu tu Google Sheets...');
    const result = await requestCloud({ action: 'load' });
    if (!result.data) {
      setSyncStatus('Google Sheets chua co du lieu. Hay bam Day len tu may co du lieu truoc.');
      return;
    }
    data = { updatedAt: new Date().toISOString(), projects: [], goals: [], tasks: [], ...result.data };
    saveData({ touch: false });
    render();
    setSyncStatus(`Da tai ve luc ${new Date(result.updatedAt || data.updatedAt).toLocaleString('vi-VN')}.`);
  } catch (error) {
    setSyncStatus(`Loi tai ve: ${error.message}`);
  }
}

render();
