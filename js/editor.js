const canvas = document.getElementById('photo-canvas');
const ctx = canvas.getContext('2d');

let baseImage = null;
let currentFilter = 'none';
let canvasElements = [];
let activeElement = null;
let interactionMode = null; // 'drag', 'rotate', 'pinch'
let startAngle = 0;
let initialPinchDist = 0;
let initialScale = 1;
let currentFrameIndex = 0;
const frameStyles = ['none', 'gold', 'purple', 'royal'];

function initEditorWithImage(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const maxWidth = 800;
            const maxHeight = 1200;
            const scale = Math.min(
                img.width > maxWidth ? maxWidth / img.width : 1,
                img.height > maxHeight ? maxHeight / img.height : 1
            );
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);

            baseImage = img;
            currentFilter = 'none';
            canvasElements = [];
            activeElement = null;
            currentFrameIndex = 0;
            renderCanvas(true);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function applyFilter(filterStr) {
    currentFilter = filterStr;
    renderCanvas(true);
}

function promptAddText() {
    const text = prompt('اكتب النص الذي تريد إضافته على الصورة:');
    if (!text || !text.trim()) return;

    const fontSize = Math.max(32, Math.floor(canvas.width / 14));
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
    const textWidth = ctx.measureText(text.trim()).width;

    const newEl = {
        type: 'text',
        content: text.trim(),
        x: canvas.width / 2,
        y: canvas.height / 2,
        width: textWidth + 24,
        height: fontSize + 16,
        rotation: 0,
        scale: 1,
        color: '#f59e0b',
        size: fontSize
    };
    canvasElements.push(newEl);
    activeElement = newEl;
    renderCanvas(true);
}

function addStickerToCanvas(src) {
    const img = new Image();
    img.onload = function() {
        const size = Math.floor(canvas.width / 3.5);
        const newEl = {
            type: 'sticker',
            img: img,
            x: canvas.width / 2,
            y: canvas.height / 2,
            width: size,
            height: size,
            rotation: 0,
            scale: 1
        };
        canvasElements.push(newEl);
        activeElement = newEl;
        renderCanvas(true);
    };
    img.src = src;
}

function renderCanvas(showControls = true) {
    if (!baseImage) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. رسم الصورة الأساسية بالفلتر
    ctx.save();
    ctx.filter = currentFilter;
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    // 2. رسم النصوص والملصقات
    canvasElements.forEach(el => {
        ctx.save();
        ctx.translate(el.x, el.y);
        ctx.rotate(el.rotation);
        ctx.scale(el.scale, el.scale);

        if (el.type === 'text') {
            ctx.font = `bold ${el.size}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#000';
            ctx.strokeText(el.content, 0, 0);
            ctx.fillStyle = el.color;
            ctx.fillText(el.content, 0, 0);
        } else if (el.type === 'sticker') {
            ctx.drawImage(el.img, -el.width / 2, -el.height / 2, el.width, el.height);
        }

        // رسم مربع التحكم وأزرار الحذف والتدوير للعنصر المحدد فقط
        if (showControls && el === activeElement) {
            const hw = el.width / 2;
            const hh = el.height / 2;
            const btnRadius = Math.max(16, Math.floor(canvas.width * 0.035)) / el.scale;

            // المربع المحيط
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2 / el.scale;
            ctx.setLineDash([6 / el.scale, 4 / el.scale]);
            ctx.strokeRect(-hw, -hh, el.width, el.height);
            ctx.setLineDash([]);

            // زر الحذف (X) في الزاوية العلوية اليسرى
            ctx.beginPath();
            ctx.arc(-hw, -hh, btnRadius, 0, Math.PI * 2);
            ctx.fillStyle = '#ef4444';
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = `bold ${btnRadius * 1.2}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✕', -hw, -hh);

            // زر التدوير (↻) في الزاوية السفلية اليمنى المقابلة
            ctx.beginPath();
            ctx.arc(hw, hh, btnRadius, 0, Math.PI * 2);
            ctx.fillStyle = '#a855f7';
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.fillText('↻', hw, hh);
        }

        ctx.restore();
    });

    // 3. رسم الإطار الخارجي المختار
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

function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
    };
}

function toLocalSpace(pt, el) {
    const dx = pt.x - el.x;
    const dy = pt.y - el.y;
    const cos = Math.cos(-el.rotation);
    const sin = Math.sin(-el.rotation);
    return {
        x: (dx * cos - dy * sin) / el.scale,
        y: (dx * sin + dy * cos) / el.scale
    };
}

function handlePointerDown(e) {
    if (e.touches && e.touches.length === 2 && activeElement) {
        e.preventDefault();
        interactionMode = 'pinch';
        const p1 = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
        const p2 = getCanvasPoint(e.touches[1].clientX, e.touches[1].clientY);
        initialPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        initialScale = activeElement.scale;
        return;
    }

    const touch = e.touches ? e.touches[0] : e;
    const pt = getCanvasPoint(touch.clientX, touch.clientY);

    // فحص أزرار التحكم (حذف أو تدوير) للعنصر النشط أولاً
    if (activeElement) {
        const local = toLocalSpace(pt, activeElement);
        const hw = activeElement.width / 2;
        const hh = activeElement.height / 2;
        const hitRadius = Math.max(24, Math.floor(canvas.width * 0.05)) / activeElement.scale;

        // الضغط على زر الحذف (X)
        if (Math.hypot(local.x - (-hw), local.y - (-hh)) <= hitRadius) {
            canvasElements = canvasElements.filter(item => item !== activeElement);
            activeElement = null;
            interactionMode = null;
            renderCanvas(true);
            return;
        }

        // الضغط على زر التدوير (↻)
        if (Math.hypot(local.x - hw, local.y - hh) <= hitRadius) {
            interactionMode = 'rotate';
            startAngle = Math.atan2(pt.y - activeElement.y, pt.x - activeElement.x) - activeElement.rotation;
            return;
        }
    }

    // البحث عن عنصر تم لمسه لتحريكه
    let found = null;
    for (let i = canvasElements.length - 1; i >= 0; i--) {
        const el = canvasElements[i];
        const local = toLocalSpace(pt, el);
        if (Math.abs(local.x) <= el.width / 2 && Math.abs(local.y) <= el.height / 2) {
            found = el;
            break;
        }
    }

    activeElement = found;
    interactionMode = found ? 'drag' : null;
    renderCanvas(true);
}

function handlePointerMove(e) {
    if (!activeElement || !interactionMode) return;
    e.preventDefault();

    if (interactionMode === 'pinch' && e.touches && e.touches.length === 2) {
        const p1 = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
        const p2 = getCanvasPoint(e.touches[1].clientX, e.touches[1].clientY);
        const currentDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (initialPinchDist > 0) {
            const newScale = initialScale * (currentDist / initialPinchDist);
            activeElement.scale = Math.min(Math.max(newScale, 0.3), 4.0);
        }
        renderCanvas(true);
        return;
    }

    const touch = e.touches ? e.touches[0] : e;
    const pt = getCanvasPoint(touch.clientX, touch.clientY);

    if (interactionMode === 'drag') {
        activeElement.x = pt.x;
        activeElement.y = pt.y;
    } else if (interactionMode === 'rotate') {
        const currentAngle = Math.atan2(pt.y - activeElement.y, pt.x - activeElement.x);
        activeElement.rotation = currentAngle - startAngle;
    }
    renderCanvas(true);
}

function handlePointerUp() {
    interactionMode = null;
}

canvas.addEventListener('mousedown', handlePointerDown);
canvas.addEventListener('mousemove', handlePointerMove);
canvas.addEventListener('mouseup', handlePointerUp);
canvas.addEventListener('touchstart', handlePointerDown, { passive: false });
canvas.addEventListener('touchmove', handlePointerMove, { passive: false });
canvas.addEventListener('touchend', handlePointerUp);

function cycleFrame() {
    currentFrameIndex = (currentFrameIndex + 1) % frameStyles.length;
    renderCanvas(true);
}

// حفظ الصورة النهائية بدون إظهار مربعات التحكم
function getFinalImageDataURL() {
    renderCanvas(false);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    renderCanvas(true);
    return dataUrl;
}
