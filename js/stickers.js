// غيّر هذا الرقم ليتطابق مع عدد الملصقات التي تضعها داخل مجلد stickers
const stickersCount = 10;

function loadStickersGallery(onSelectSticker) {
    const container = document.getElementById('stickers-bar');
    if (!container) return;

    container.innerHTML = '';

    for (let i = 1; i <= stickersCount; i++) {
        const img = document.createElement('img');
        img.src = `stickers/${i}.png`;
        img.className = 'sticker-thumb';
        img.alt = `ملصق ${i}`;

        // إخفاء العنصر تلقائياً إذا لم تكن الصورة موجودة بعد في المجلد
        img.onerror = function() {
            this.style.display = 'none';
        };

        img.onclick = () => onSelectSticker(img.src);
        container.appendChild(img);
    }
}
