class JournalEntry {
    constructor(title, content, mood) {
        this.id = Date.now().toString();
        this.title = title;
        this.content = content;
        this.mood = mood;

        // Format date as DD/MM/YYYY
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const year = today.getFullYear();
        this.date = `${day}/${month}/${year}`;
    }
}

module.exports = { JournalEntry };