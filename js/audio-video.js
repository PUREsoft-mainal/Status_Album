async function shareImageOrVideo(imageDataUrl, audioBlob, commentText) {
    try {
        const response = await fetch(imageDataUrl);
        const imageBlob = await response.blob();
        const imageFile = new File([imageBlob], 'The_HONOR_Memory.jpg', { type: 'image/jpeg' });

        if (!audioBlob) {
            if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
                await navigator.share({
                    title: 'ذكرى من تطبيق The HONOR',
                    text: commentText || 'ذكرى جميلة من ألبوم The HONOR',
                    files: [imageFile]
                });
            } else {
                downloadFallback(imageDataUrl, 'The_HONOR_Memory.jpg');
            }
            return;
        }

        alert('جاري دمج الصورة مع الصوت لتجهيز ملف المشاركة...');
        const videoBlob = await combineImageAndAudioToVideo(imageDataUrl, audioBlob);
        const videoFile = new File([videoBlob], 'The_HONOR_Story.webm', { type: 'video/webm' });

        if (navigator.canShare && navigator.canShare({ files: [videoFile] })) {
            await navigator.share({
                title: 'ستوري The HONOR',
                text: commentText || 'ذكرى صوتية من تطبيق The HONOR',
                files: [videoFile]
            });
        } else {
            const url = URL.createObjectURL(videoBlob);
            downloadFallback(url, 'The_HONOR_Story.webm');
        }
    } catch (err) {
        console.error('خطأ في المشاركة:', err);
        downloadFallback(imageDataUrl, 'The_HONOR_Memory.jpg');
    }
}

function combineImageAndAudioToVideo(imageDataUrl, audioBlob) {
    return new Promise((resolve) => {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            tempCanvas.width = img.width;
            tempCanvas.height = img.height;

            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioCtx.createMediaElementSource(audio);
            const dest = audioCtx.createMediaStreamDestination();
            source.connect(dest);
            source.connect(audioCtx.destination);

            const canvasStream = tempCanvas.captureStream(15);
            const combinedStream = new MediaStream([
                ...canvasStream.getVideoTracks(),
                ...dest.stream.getAudioTracks()
            ]);

            const recorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm' });
            const chunks = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = () => {
                audioCtx.close();
                resolve(new Blob(chunks, { type: 'video/webm' }));
            };

            const drawInterval = setInterval(() => {
                tempCtx.drawImage(img, 0, 0);
            }, 66);

            recorder.start();
            audio.play();

            const maxDuration = 15000;
            const stopTimeout = setTimeout(() => {
                if (recorder.state === 'recording') {
                    audio.pause();
                    clearInterval(drawInterval);
                    recorder.stop();
                }
            }, maxDuration);

            audio.onended = () => {
                clearTimeout(stopTimeout);
                clearInterval(drawInterval);
                if (recorder.state === 'recording') recorder.stop();
            };
        };
        img.src = imageDataUrl;
    });
}

function downloadFallback(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}
