let selectedAudioBlob = null;
let activeStory = null;

document.addEventListener('DOMContentLoaded', () => {
    loadStoriesList();
    loadStickersGallery((stickerSrc) => addStickerToCanvas(stickerSrc));
});

document.getElementById('image-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    selectedAudioBlob = null;
    document.getElementById('audio-status').style.display = 'none';
    document.getElementById('story-comment').value = '';
    document.getElementById('editor-section').style.display = 'block';

    initEditorWithImage(file);
});

document.getElementById('audio-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    selectedAudioBlob = file;
    const badge = document.getElementById('audio-status');
    badge.textContent = `🎵 تم إرفاق الصوت: ${file.name}`;
    badge.style.display = 'block';
});

function closeEditor() {
    document.getElementById('editor-section').style.display = 'none';
    document.getElementById('image-input').value = '';
    selectedAudioBlob = null;
}

async function saveCurrentStory() {
    const imageDataUrl = getFinalImageDataURL();
    const comment = document.getElementById('story-comment').value.trim();

    const storyObj = {
        image: imageDataUrl,
        audio: selectedAudioBlob,
        comment: comment,
        date: new Date().toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    };

    await addStoryToDB(storyObj);
    closeEditor();
    loadStoriesList();
    alert('تم حفظ الذكرى بنجاح في ألبوم The HONOR!');
}

async function exportAndShare() {
    const imageDataUrl = getFinalImageDataURL();
    const comment = document.getElementById('story-comment').value.trim();
    await shareImageOrVideo(imageDataUrl, selectedAudioBlob, comment);
}

async function loadStoriesList() {
    const stories = await getAllStoriesFromDB();
    const container = document.getElementById('stories-list');
    const addBtn = container.querySelector('.story-add');
    const fileInput = container.querySelector('#image-input');

    container.innerHTML = '';
    container.appendChild(addBtn);
    container.appendChild(fileInput);

    stories.forEach(story => {
        const item = document.createElement('div');
        item.className = 'story-item';
        item.innerHTML = `
            <img src="${story.image}" alt="ذكرى">
            <small>${story.comment || story.date}</small>
        `;
        item.onclick = () => openStoryViewer(story);
        container.appendChild(item);
    });
}

function openStoryViewer(story) {
    activeStory = story;
    document.getElementById('viewer-img').src = story.image;
    document.getElementById('viewer-date').textContent = story.date;

    const commentBox = document.getElementById('viewer-comment');
    if (story.comment) {
        commentBox.textContent = story.comment;
        commentBox.style.display = 'block';
    } else {
        commentBox.style.display = 'none';
    }

    const audioPlayer = document.getElementById('viewer-audio');
    if (story.audio) {
        audioPlayer.src = URL.createObjectURL(story.audio);
        audioPlayer.play().catch(() => {});
    } else {
        audioPlayer.src = '';
    }

    document.getElementById('story-viewer').style.display = 'flex';
}

function closeViewer() {
    const audioPlayer = document.getElementById('viewer-audio');
    audioPlayer.pause();
    audioPlayer.src = '';
    document.getElementById('story-viewer').style.display = 'none';
    activeStory = null;
}

async function shareActiveStory() {
    if (!activeStory) return;
    await shareImageOrVideo(activeStory.image, activeStory.audio, activeStory.comment);
}

async function deleteActiveStory() {
    if (!activeStory) return;
    if (confirm('هل أنت متأكد من حذف هذه الذكرى نهائياً؟')) {
        await deleteStoryFromDB(activeStory.id);
        closeViewer();
        loadStoriesList();
    }
}
