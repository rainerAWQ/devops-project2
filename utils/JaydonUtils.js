const fs = require('fs').promises;
const path = require('path');
const RESOURCES_FILE = path.join('utils', 'entries.json');
const TEMPLATE_FILE = path.join('utils', 'entries.template.json');

async function viewEntry(req, res) {
    try {
        const data = await fs.readFile(RESOURCES_FILE, 'utf8');
        const allEntries = JSON.parse(data);
        return res.status(200).json(allEntries);
    } catch (error) {
        // Handle case where file does not exist yet
        if (error.code === 'ENOENT') {
            return res.status(200).json([]); // return empty list if no file
        }
        return res.status(500).json({ message: error.message });
    }
}
module.exports = { viewEntry };