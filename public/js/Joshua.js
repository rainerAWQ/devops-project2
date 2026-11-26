// Function to open the edit modal and pre-fill it with the selected resource's data
function editEntry(data) {
    var selectedEntry = JSON.parse(data);
    // Pre-fill the modal input fields with the current resource details
    document.getElementById("editTitle").value = selectedEntry.title;
    document.getElementById("editContent").value = selectedEntry.content;

    // Pre-select the matching mood radio button
    var moodRadios = document.getElementsByName("mood");
    for (var i = 0; i < moodRadios.length; i++) {
        moodRadios[i].checked = (moodRadios[i].value.toLowerCase() === selectedEntry.mood.toLowerCase());
    }

    // Clear any previous error messages when opening the modal
    document.getElementById("editTitleError").innerText = "";
    document.getElementById("editContentError").innerText = "";
    document.getElementById("editMoodError").innerText = "";

    // Set update button's onclick attribute to call updateResource() with resource's ID
    document.getElementById("updateButton").setAttribute(
        "onclick",
        'updateEntry("' + selectedEntry.id + '")'
    );
    // Show the edit modal using Bootstrap's modal method
    $('#editEntryModal').modal('show');
}

// Function to send updated resource data to the backend API
function updateEntry(id) {
    var response = "";
    var selectedMood = document.querySelector('input[name="mood"]:checked');

    // Create a JSON object from the modal input fields
    var jsonData = {
        title: document.getElementById("editTitle").value.trim(),
        content: document.getElementById("editContent").value.trim(),
        mood: selectedMood ? selectedMood.value : "",
    };

    // Get error display elements and reset previous messages
    var titleError = document.getElementById("editTitleError");
    var contentError = document.getElementById("editContentError");
    var moodError = document.getElementById("editMoodError");
    titleError.innerText = "";
    contentError.innerText = "";
    moodError.innerText = "";

    var hasError = false;

    // 1. Check for empty fields / unselected mood image
    if (jsonData.title == "") {
        titleError.innerText = "Title is required. Please enter a unique journal title.";
        hasError = true;
    }
    if (jsonData.content == "") {
        contentError.innerText = "Content is required. Please write your journal entry.";
        hasError = true;
    }
    if (jsonData.mood == "") {
        moodError.innerText = "Mood is required. Please select a mood image (Good, Neutral, or Bad).";
        hasError = true;
    }

    // 2. Check for sensitive words in title and content
    var sensitiveWords = ["fuck", "shit", "profanity", "bitch", "violence"]; // Replace/expand with your word list
    for (var i = 0; i < sensitiveWords.length; i++) {
        var word = sensitiveWords[i].toLowerCase();
        if (jsonData.title.toLowerCase().includes(word)) {
            titleError.innerText = "Title contains sensitive or inappropriate words. Please remove them.";
            hasError = true;
        }
        if (jsonData.content.toLowerCase().includes(word)) {
            contentError.innerText = "Content contains sensitive or inappropriate words. Please remove them.";
            hasError = true;
        }
    }

    // 3. Safeguard check that selected mood is strictly "good", "neutral", or "bad"
    var allowedMoods = ["good", "neutral", "bad"];
    if (jsonData.mood != "" && allowedMoods.indexOf(jsonData.mood.toLowerCase()) === -1) {
        moodError.innerText = "Invalid mood selection. Please select Good, Neutral, or Bad.";
        hasError = true;
    }

    // Stop execution if any frontend validation failed
    if (hasError) {
        return;
    }

    // Configure the request as PUT to the edit-resource endpoint with the resource ID
    var request = new XMLHttpRequest();
    request.open("PUT", "/edit-entry/" + id, true);
    request.setRequestHeader('Content-Type', 'application/json');
    request.onload = function () {
        response = JSON.parse(request.responseText); // Parse JSON response
        // If the backend confirms success, show an alert and reload the page
        if (response.message == "Journal entry updated successfully!") {
            alert('Edited Journal entry: ' + jsonData.title + '!');
            $('#editEntryModal').modal('hide'); // Close modal
            viewEntry(); // Reload table content
        } else if (request.status === 409 || response.message == "A journal entry with this title already exists.") {
            // Display duplicate title error directly under the title input field
            titleError.innerText = "This title already exists. Please choose a different title.";
        } else {
            // Show error if update failed
            alert('Journal entry could not be edited!');
        }
    };
    // Send the JSON data to the server
    request.send(JSON.stringify(jsonData));
}