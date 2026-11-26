const fs = require('fs').promises;
const path = require('path');

const RESOURCES_FILE = path.join('utils', 'entries.json');
const TEMPLATE_FILE = path.join('utils', 'entries.template.json');

async function editEntry(req, res) {
    try {
        const { id } = req.params;
        const { title, content, mood } = req.body;
        let entries = [];
        try {
            const data = await fs.readFile(RESOURCES_FILE, 'utf8');
            entries = JSON.parse(data);
        } catch (err) {
            if (err.code === 'ENOENT') {
                return res.status(404).json({ message: 'No editable journal entries found.' });
            } else {
                throw err;
            }
        }
        const isDuplicate = title && entries.some(
            (entry) => entry.id != id && entry.title.trim().toLowerCase() === title.trim().toLowerCase()
        );
        if (isDuplicate) {
            return res.status(409).json({ message: 'A journal entry with this title already exists.' });
        }
        const entryIndex = entries.findIndex(r => r.id == id);
        if (entryIndex === -1) {
            return res.status(404).json({ message: 'Journal entry not found.' });
        }
        // Update entry fields
        entries[entryIndex] = {
            ...entries[entryIndex],
            title: title || entries[entryIndex].title,
            content: content || entries[entryIndex].content,
            mood: mood || entries[entryIndex].mood
        };
        await fs.writeFile(RESOURCES_FILE, JSON.stringify(entries, null, 2),
            'utf8');
        return res.status(200).json({
            message: 'Journal entry updated successfully!',
            entry: entries[entryIndex]
        });
    } catch (error) {
        console.error('Error updating journal entry', error);
        return res.status(500).json({ message: error.message });
    }
}
module.exports = { editEntry };