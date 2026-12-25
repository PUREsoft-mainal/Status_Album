window.onerror = function(msg, url, line) {
    alert("تنبيه برمجي: " + msg + "\nفي الملف: " + url + "\nالسطر: " + line);
};

let rawAudioFile = null;
let trimStartSec = 0;
let trimEndSec = 0;
let activeStory = null;

document.addEventListener('DOMContentLoaded', () => {
    loadStoriesList();
    loadStickersGallery((stickerSrc) => addStickerToCanvas(stickerSrc));
    setupTrimmerListeners();
});

function formatTime(sec) {
    if (isNaN(sec) || sec < 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

document.getElementById('media-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    removeSelectedAudio();
    document.getElementById('story-comment').value = '';
    document.getElementById('editor-section').style.display = 'flex';

    initEditorWithImage(file);
});

document.getElementById('audio-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    rawAudioFile = file;
    const player = document.getElementById('preview-audio-player');
    player.src = URL.createObjectURL(file);

    player.onloadedmetadata = () => {
        const totalDur = player.duration;
        const startSlider = document.getElementById('trim-start');
        const endSlider = document.getElementById('trim-end');

        startSlider.max = totalDur;
        endSlider.max = totalDur;

        trimStartSec = 0;
        trimEndSec = Math.min(30, totalDur); // افتراضياً أول 30 ثانية أو كامل المقطع إذا كان أقصر

        startSlider.value = trimStartSec;
        endSlider.value = trimEndSec;

        updateTrimmerUI();
        document.getElementById('audio-trimmer-box').style.display = 'block';
    };
});

function setupTrimmerListeners() {
    const startSlider = document.getElementById('trim-start');
    const endSlider = document.getElementById('trim-end');
    const player = document.getElementById('preview-audio-player');

    startSlider.addEventListener('input', () => {
        let val = parseFloat(startSlider.value);
        if (val >= trimEndSec - 1) {
            val = Math.max(0, trimEndSec - 1);
            startSlider.value = val;
        }
        trimStartSec = val;
        player.currentTime = trimStartSec;
        updateTrimmerUI();
    });

    endSlider.addEventListener('input', () => {
        let val = parseFloat(endSlider.value);
        if (val <= trimStartSec + 1) {
            val = Math.min(parseFloat(endSlider.max), trimStartSec + 1);
            endSlider.value = val;
        }
        trimEndSec = val;
        updateTrimmerUI();
    });

    // إيقاف البروفة وتكرارها داخل حدود العلامتين فقط
    player.addEventListener('timeupdate', () => {
        if (player.currentTime >= trimEndSec) {
            player.currentTime = trimStartSec;
        }
    });
}

function updateTrimmerUI() {
    document.getElementById('trim-start-time').textContent = formatTime(trimStartSec);
    document.getElementById('trim-end-time').textContent = formatTime(trimEndSec);
    const clipLen = Math.max(0, trimEndSec - trimStartSec);
    document.getElementById('trim-duration-label').textContent = `مدة المقطع: ${formatTime(clipLen)}`;
}

function toggleAudioPreview() {
    const player = document.getElementById('preview-audio-player');
    const btn = document.getElementById('btn-preview-audio');
    if (player.paused) {
        if (player.currentTime < trimStartSec || player.currentTime >= trimEndSec) {
            player.currentTime = trimStartSec;
        }
        player.play();
        btn.textContent = '⏸️ إيقاف';
    } else {
        player.pause();
        btn.textContent = '▶️ بروفة';
    }
}

function removeSelectedAudio() {
    const player = document.getElementById('preview-audio-player');
    player.pause();
    player.src = '';
    rawAudioFile = null;
    document.getElementById('audio-input').value = '';
    document.getElementById('audio-trimmer-box').style.display = 'none';
    document.getElementById('btn-preview-audio').textContent = '▶️ بروفة';
}

function closeEditor() {
    removeSelectedAudio();
    document.getElementById('editor-section').style.display = 'none';
    document.getElementById('image-input').value = '';
}

async function saveCurrentStory() {
    const imageDataUrl = getFinalImageDataURL();
    const comment = document.getElementById('story-comment').value.trim();

    let finalAudioBlob = null;
    if (rawAudioFile) {
        finalAudioBlob = await cropAudioToWavBlob(rawAudioFile, trimStartSec, trimEndSec);
    }

    const storyObj = {
        image: imageDataUrl,
        audio: finalAudioBlob,
        comment: comment,
        date: new Date().toLocaleDateString('ar-EG', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        })
    };

    await addStoryToDB(storyObj);
    closeEditor();
    loadStoriesList();
    alert('تم حفظ الذكرى بنجاح في ألبوم Status_Album!');
}

async function exportAndShare() {
    const imageDataUrl = getFinalImageDataURL();
    const comment = document.getElementById('story-comment').value.trim();

    let finalAudioBlob = null;
    if (rawAudioFile) {
        finalAudioBlob = await cropAudioToWavBlob(rawAudioFile, trimStartSec, trimEndSec);
    }

    await shareImageOrVideo(imageDataUrl, finalAudioBlob, comment);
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
    const soundBtn = document.getElementById('viewer-sound-btn');

    if (story.audio) {
        soundBtn.style.display = 'block';
        audioPlayer.src = URL.createObjectURL(story.audio);
        audioPlayer.currentTime = 0;
        audioPlayer.play().then(() => {
            soundBtn.textContent = '🔊';
        }).catch(() => {
            soundBtn.textContent = '🔇';
        });
    } else {
        soundBtn.style.display = 'none';
        audioPlayer.src = '';
    }

    document.getElementById('story-viewer').style.display = 'flex';
}

function toggleViewerAudio() {
    const audioPlayer = document.getElementById('viewer-audio');
    const soundBtn = document.getElementById('viewer-sound-btn');
    if (audioPlayer.paused) {
        audioPlayer.play();
        soundBtn.textContent = '🔊';
    } else {
        audioPlayer.pause();
        soundBtn.textContent = '🔇';
    }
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
