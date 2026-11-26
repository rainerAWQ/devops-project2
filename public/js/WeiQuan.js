const journalForm = document.getElementById('journalForm');
const formMessage = document.getElementById('formMessage');

function showMessage(text, type) {
    formMessage.textContent = text;
    formMessage.className = type; // "success" or "error"
}

function validate(title, content, mood) {
    if (!title || !content || !mood) {
        return 'Title, content, and mood are all required.';
    }
    if (!/^[A-Z]/.test(title)) {
        return 'Title must start with an uppercase letter.';
    }
    if (content.length > 255) {
        return 'Content must not exceed 255 characters.';
    }
    return null;
}

journalForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = journalForm.elements['title'].value.trim();
    const content = journalForm.elements['content'].value.trim();
    const checkedMood = journalForm.querySelector('input[name="mood"]:checked');
    const mood = checkedMood ? checkedMood.value : '';

    // Client-side validation (mirrors backend rules)
    const error = validate(title, content, mood);
    if (error) {
        showMessage(error, 'error');
        return;
    }

    const submitBtn = journalForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
        const response = await fetch('/add-entry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, content, mood })
        });

        // Backend may return JSON or plain text; handle both safely
        let data = {};
        const raw = await response.text();
        try {
            data = raw ? JSON.parse(raw) : {};
        } catch {
            data = { message: raw };
        }

        const backendMessage = data.message || data.error || '';

        if (response.status === 201) {
            showMessage(backendMessage || 'Journal entry created successfully!', 'success');
            journalForm.reset();
        } else if (response.status === 400 || response.status === 409) {
            showMessage(backendMessage || 'Could not create the entry. Please check your input.', 'error');
        } else {
            showMessage(backendMessage || `Unexpected error (${response.status}).`, 'error');
        }
    } catch (err) {
        showMessage('Network error. Please check your connection and try again.', 'error');
    } finally {
        submitBtn.disabled = false;
    }
});