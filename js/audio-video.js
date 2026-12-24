// قص الجزء المحدد من الصوت وإنتاج ملف WAV جديد بالمدة المقصوصة فقط
async function cropAudioToWavBlob(audioFile, startSec, endSec) {
    const arrayBuffer = await audioFile.arrayBuffer();
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

    const sampleRate = audioBuffer.sampleRate;
    const startOffset = Math.floor(startSec * sampleRate);
    const endOffset = Math.min(Math.floor(endSec * sampleRate), audioBuffer.length);
    const frameCount = Math.max(1, endOffset - startOffset);
    const numChannels = audioBuffer.numberOfChannels;

    const trimmedBuffer = audioCtx.createBuffer(numChannels, frameCount, sampleRate);
    for (let ch = 0; ch < numChannels; ch++) {
        const channelData = audioBuffer.getChannelData(ch).subarray(startOffset, endOffset);
        trimmedBuffer.copyToChannel(channelData, ch, 0);
    }

    const wavBlob = audioBufferToWav(trimmedBuffer);
    audioCtx.close();
    return wavBlob;
}

function audioBufferToWav(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    const samples = buffer.length;
    const blockAlign = numChannels * (bitDepth / 8);
    const byteRate = sampleRate * blockAlign;
    const dataSize = samples * blockAlign;
    const arrayBuffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(arrayBuffer);

    const writeString = (offset, str) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < samples; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
            let sample = buffer.getChannelData(ch)[i];
            sample = Math.max(-1, Math.min(1, sample));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
        }
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' });
}

async function shareImageOrVideo(imageDataUrl, audioBlob, commentText) {
    try {
        const response = await fetch(imageDataUrl);
        const imageBlob = await response.blob();
        const imageFile = new File([imageBlob], 'Status_Album_Memory.jpg', { type: 'image/jpeg' });

        if (!audioBlob) {
            if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
                await navigator.share({
                    title: 'ذكرى من Status_Album',
                    text: commentText || 'ذكرى جميلة من تطبيق Status_Album - The HONOR',
                    files: [imageFile]
                });
            } else {
                downloadFallback(imageDataUrl, 'Status_Album_Memory.jpg');
            }
            return;
        }

        alert('جاري دمج الصورة مع المقطع الصوتي المقصوص...');
        const videoBlob = await combineImageAndAudioToVideo(imageDataUrl, audioBlob);
        const videoFile = new File([videoBlob], 'Status_Album_Story.webm', { type: 'video/webm' });

        if (navigator.canShare && navigator.canShare({ files: [videoFile] })) {
            await navigator.share({
                title: 'ستوري Status_Album',
                text: commentText || 'ذكرى صوتية من Status_Album - The HONOR',
                files: [videoFile]
            });
        } else {
            const url = URL.createObjectURL(videoBlob);
            downloadFallback(url, 'Status_Album_Story.webm');
        }
    } catch (err) {
        console.error('خطأ في المشاركة:', err);
        downloadFallback(imageDataUrl, 'Status_Album_Memory.jpg');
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

            audio.onended = () => {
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
