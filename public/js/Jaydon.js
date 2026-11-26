// ---- Adjust these to match your index.js routes ----
const VIEW_URL = '/view-entry';
const EDIT_URL = (id) => `/edit-entry/${id}`;
const EDIT_METHOD = 'PUT';
const DELETE_URL = (id) => `/delete-entry/${id}`;
const DELETE_METHOD = 'DELETE';
// -----------------------------------------------------

const MOODS = ['Good', 'Neutral', 'Bad'];
const CHEVRON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
    'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polyline points="6 9 12 15 18 9"/></svg>';

const entriesList = document.getElementById('entriesList');
const pageMessage = document.getElementById('pageMessage');

let allEntries = [];
let openId = null;
let editingId = null;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function showPageMessage(text, type) {
    pageMessage.textContent = text;
    pageMessage.className = text ? type : '';
}

async function readJson(response) {
    const raw = await response.text();
    try {
        return raw ? JSON.parse(raw) : {};
    } catch {
        return { message: raw };
    }
}

function parseDate(d) {
    const [day, month, year] = (d || '').split('/').map(Number);
    return new Date(year || 0, (month || 1) - 1, day || 1).getTime();
}

function faceSrc(mood, selected) {
    return `images/${mood.toLowerCase()}${selected ? '-selected' : ''}.png`;
}

// ---------- Load ----------
async function viewEntry() {
    try {
        const response = await fetch(VIEW_URL);
        if (!response.ok) throw new Error('Failed to load entries');
        allEntries = await response.json();
        showPageMessage('', '');
        render();
    } catch (err) {
        showPageMessage('Could not load journal entries.', 'error');
    }
}

// ---------- Render ----------
function render() {
    const list = [...allEntries]
        .sort((a, b) => parseDate(b.date) - parseDate(a.date) || Number(b.id) - Number(a.id));

    entriesList.innerHTML = '';

    if (list.length === 0) {
        entriesList.appendChild(el('p', 'date-heading', 'No journal entries yet.'));
        return;
    }

    let lastDate = null;
    list.forEach((entry) => {
        if (entry.date !== lastDate) {
            entriesList.appendChild(el('h3', 'date-heading', entry.date));
            lastDate = entry.date;
        }
        entriesList.appendChild(buildCard(entry));
    });
}

function buildCard(entry) {
    const isOpen = openId === entry.id;
    const isEditing = editingId === entry.id;

    const card = el('div', 'entry-card' + (isOpen ? ' open' : ''));

    // Header
    const header = el('div', 'entry-header');
    let titleInput = null;

    if (isEditing) {
        titleInput = el('input');
        titleInput.type = 'text';
        titleInput.value = entry.title;
        titleInput.addEventListener('click', (e) => e.stopPropagation());
        header.appendChild(titleInput);
    } else {
        header.appendChild(el('span', 'entry-title', entry.title));
    }

    const chevron = el('span', 'chevron');
    chevron.innerHTML = CHEVRON; // static string, no user data
    header.appendChild(chevron);

    header.addEventListener('click', () => {
        if (isEditing) return;
        openId = isOpen ? null : entry.id;
        render();
    });
    card.appendChild(header);

    if (!isOpen) return card;

    // Body
    const body = el('div', 'entry-body');
    body.appendChild(el('div', 'mood-label', 'Mood'));

    let draftMood = entry.mood;
    const faces = el('div', 'entry-faces');
    const faceImgs = {};

    function refreshFaces() {
        MOODS.forEach((m) => {
            faceImgs[m].src = faceSrc(m, m === draftMood);
        });
    }

    MOODS.forEach((m) => {
        const btn = el('button', 'face' + (isEditing ? ' editable' : ''));
        btn.type = 'button';
        btn.setAttribute('aria-label', m);
        const img = el('img');
        img.alt = m;
        faceImgs[m] = img;
        btn.appendChild(img);
        if (isEditing) {
            btn.addEventListener('click', () => {
                draftMood = m;
                refreshFaces();
            });
        }
        faces.appendChild(btn);
    });
    refreshFaces();
    body.appendChild(faces);

    let contentArea = null;
    if (isEditing) {
        contentArea = el('textarea');
        contentArea.maxLength = 255;
        contentArea.value = entry.content;
        body.appendChild(contentArea);
    } else {
        body.appendChild(el('div', 'entry-content', entry.content));
    }

    const errorLine = el('p', 'entry-error');
    errorLine.setAttribute('role', 'alert');
    body.appendChild(errorLine);

    const actions = el('div', 'entry-actions');

    if (isEditing) {
        const cancelBtn = el('button', 'btn-cancel', 'Cancel');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', () => {
            editingId = null;
            render();
        });

        const saveBtn = el('button', 'btn-save', 'Save');
        saveBtn.type = 'button';
        saveBtn.addEventListener('click', async () => {
            const title = titleInput.value.trim();
            const content = contentArea.value.trim();

            if (!title || !content || !draftMood) {
                errorLine.textContent = 'Title, content, and mood are all required.';
                return;
            }
            if (!/^[A-Z]/.test(title)) {
                errorLine.textContent = 'Title must start with an uppercase letter.';
                return;
            }
            if (content.length > 255) {
                errorLine.textContent = 'Content must not exceed 255 characters.';
                return;
            }

            saveBtn.disabled = true;
            try {
                const response = await fetch(EDIT_URL(entry.id), {
                    method: EDIT_METHOD,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, content, mood: draftMood })
                });
                const data = await readJson(response);

                if (response.ok) {
                    const index = allEntries.findIndex((e) => e.id === entry.id);
                    allEntries[index] = data.entry || { ...entry, title, content, mood: draftMood };
                    editingId = null;
                    showPageMessage(data.message || 'Journal entry updated.', 'success');
                    render();
                } else {
                    errorLine.textContent = data.message || `Could not save (${response.status}).`;
                    saveBtn.disabled = false;
                }
            } catch (err) {
                errorLine.textContent = 'Network error. Please try again.';
                saveBtn.disabled = false;
            }
        });

        actions.append(cancelBtn, saveBtn);
    } else {
        const editBtn = el('button', 'btn-edit', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => {
            editingId = entry.id;
            render();
        });

        const deleteBtn = el('button', 'btn-delete', 'Delete');
        deleteBtn.type = 'button';
        deleteBtn.addEventListener('click', async () => {
            if (!confirm(`Delete "${entry.title}"?`)) return;
            try {
                const response = await fetch(DELETE_URL(entry.id), { method: DELETE_METHOD });
                const data = await readJson(response);

                if (response.ok) {
                    allEntries = allEntries.filter((e) => e.id !== entry.id);
                    openId = null;
                    showPageMessage(data.message || 'Journal entry deleted.', 'success');
                    render();
                } else {
                    errorLine.textContent = data.message || `Could not delete (${response.status}).`;
                }
            } catch (err) {
                errorLine.textContent = 'Network error. Please try again.';
            }
        });

        actions.append(editBtn, deleteBtn);
    }

    body.appendChild(actions);
    card.appendChild(body);
    return card;
}

viewEntry();