const { JournalEntry } = require('../models/Journal');
const fs = require('fs').promises;
const path = require('path');

const RESOURCES_FILE = path.join('utils', 'entries.json');
const TEMPLATE_FILE = path.join('utils', 'entries.template.json');

async function addEntry(req, res) {
    try {
        const { title, content, mood } = req.body;

        if (!title || !content || !mood || !title.trim() || !content.trim()) {
            return res.status(400).json({ message: 'Title, content, and mood are required' });
        }

        if (content.trim().length > 255) {
            return res.status(400).json({ message: 'Content must be between 1 and 255 characters' });
        }

        if (!/^[A-Z]/.test(title.trim())) {
            return res.status(400).json({ message: 'Journal title must start with a capital letter.' });
        }

        let resources = [];
        try {
            const data = await fs.readFile(RESOURCES_FILE, 'utf8');
            resources = JSON.parse(data);
        } catch (err) {
            if (err.code === 'ENOENT') {
                const templateData = await fs.readFile(TEMPLATE_FILE, 'utf8');
                resources = JSON.parse(templateData);
            } else {
                throw err;
            }
        }

        const isDuplicate = resources.some(
            (entry) => entry.title.trim().toLowerCase() === title.trim().toLowerCase()
        );
        if (isDuplicate) {
            return res.status(409).json({ message: 'A journal entry with this title already exists.' });
        }

        const newEntry = new JournalEntry(title.trim(), content.trim(), mood);

        resources.push(newEntry);
        await fs.writeFile(RESOURCES_FILE, JSON.stringify(resources, null, 2), 'utf8');
        res.status(201).json({ message: 'Journal entry added successfully', entry: newEntry });
    } catch (error) {
        console.error('Error adding journal entry:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = { addEntry };