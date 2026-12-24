let selectedAudioBlob = null;
let activeStory = null;
document.addEventListener('DOMContentLoaded', () => {
loadStoriesList();
loadStickersGallery((stickerSrc) => addStickerToCanvas(stickerSrc));
});
document.getElementById('image-input').addEventListener('change', (e) => {
const file = e.target.files;
if (!file) return;
selectedAudioBlob = null;
document.getElementById('audio-status').style.display = 'none';
document.getElementById('story-comment').value = '';
document.getElementById('editor-section').style.display = 'block';
initEditorWithImage(file);
});
document.getElementById('audio-input').addEventListener('change', (e) => {
const file = e.target.files;
if (!file) return;
selectedAudioBlob = file;
const badge = document.getElementById('audio-status');
badge.textContent = 🎵 تم إرفاق الصوت: ${file.name};
badge.style.display = 'block';});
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
year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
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
