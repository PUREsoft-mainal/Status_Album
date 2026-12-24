const canvas = document.getElementById('photo-canvas');
const ctx = canvas.getContext('2d');

let baseImage = null;
let currentFilter = 'none';
let canvasElements = [];
let selectedElement = null;
let currentFrameIndex = 0;
const frameStyles = ['none', 'gold', 'purple', 'royal'];

function initEditorWithImage(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const maxWidth = 800;
            const scale = img.width > maxWidth ? maxWidth / img.width : 1;
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;

            baseImage = img;
            currentFilter = 'none';
            canvasElements = [];
            currentFrameIndex = 0;
            renderCanvas();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function applyFilter(filterStr) {
    currentFilter = filterStr;
    renderCanvas();
}

function promptAddText() {
    const text = prompt('اكتب النص الذي تريد إضافته على الصورة:');
    if (!text || !text.trim()) return;

    canvasElements.push({
        type: 'text',
        content: text.trim(),
        x: canvas.width / 2,
        y: canvas.height / 2,
        color: '#f59e0b',
        size: Math.max(28, Math.floor(canvas.width / 15))
    });
    renderCanvas();
}

function addStickerToCanvas(src) {
    const img = new Image();
    img.onload = function() {
        const size = Math.floor(canvas.width / 4);
        canvasElements.push({
            type: 'sticker',
            img: img,
            x: canvas.width / 2 - size / 2,
            y: canvas.height / 2 - size / 2,
            width: size,
            height: size
        });
        renderCanvas();
    };
    img.src = src;
}

function renderCanvas() {
    if (!baseImage) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.filter = currentFilter;
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    canvasElements.forEach(el => {
        if (el.type === 'text') {
            ctx.font = `bold ${el.size}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#000';
            ctx.strokeText(el.content, el.x, el.y);
            ctx.fillStyle = el.color;
            ctx.fillText(el.content, el.x, el.y);
        } else if (el.type === 'sticker') {
            ctx.drawImage(el.img, el.x, el.y, el.width, el.height);
        }
    });

    // رسم الإطار المختار فوق الصورة
    const activeFrame = frameStyles[currentFrameIndex];
    if (activeFrame !== 'none') {
        ctx.save();
        const pad = Math.max(12, Math.floor(canvas.width * 0.025));
        if (activeFrame === 'gold') {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = pad;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 15;
            ctx.strokeRect(pad / 2, pad / 2, canvas.width - pad, canvas.height - pad);
        } else if (activeFrame === 'purple') {
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = pad;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 15;
            ctx.strokeRect(pad / 2, pad / 2, canvas.width - pad, canvas.height - pad);
        } else if (activeFrame === 'royal') {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = pad / 2;
            ctx.strokeRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = pad / 3;
            ctx.strokeRect(pad * 1.8, pad * 1.8, canvas.width - pad * 3.6, canvas.height - pad * 3.6);
        }
        ctx.restore();
    }
}

function getTouchPos(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return {
        x: (touch.clientX - rect.left) * (canvas.width / rect.width),
        y: (touch.clientY - rect.top) * (canvas.height / rect.height)
    };
}

function handleStart(e) {
    const pos = getTouchPos(e);
    for (let i = canvasElements.length - 1; i >= 0; i--) {
        const el = canvasElements[i];
        if (el.type === 'sticker') {
            if (pos.x >= el.x && pos.x <= el.x + el.width && pos.y >= el.y && pos.y <= el.y + el.height) {
                selectedElement = el;
                break;
            }
        } else if (el.type === 'text') {
            if (Math.abs(pos.x - el.x) < 100 && Math.abs(pos.y - el.y) < 40) {
                selectedElement = el;
                break;
            }
        }
    }
}

function handleMove(e) {
    if (!selectedElement) return;
    e.preventDefault();
    const pos = getTouchPos(e);
    if (selectedElement.type === 'sticker') {
        selectedElement.x = pos.x - selectedElement.width / 2;
        selectedElement.y = pos.y - selectedElement.height / 2;
    } else {
        selectedElement.x = pos.x;
        selectedElement.y = pos.y;
    }
    renderCanvas();
}

function handleEnd() {
    selectedElement = null;
}

canvas.addEventListener('mousedown', handleStart);
canvas.addEventListener('mousemove', handleMove);
canvas.addEventListener('mouseup', handleEnd);
canvas.addEventListener('touchstart', handleStart, { passive: false });
canvas.addEventListener('touchmove', handleMove, { passive: false });
canvas.addEventListener('touchend', handleEnd);

function getFinalImageDataURL() {
    return canvas.toDataURL('image/jpeg', 0.85);
}

function cycleFrame() {
    currentFrameIndex = (currentFrameIndex + 1) % frameStyles.length;
    renderCanvas();
}

