document.addEventListener('DOMContentLoaded', async () => {
    const video = document.getElementById('webcam');
    const canvas = document.getElementById('fogCanvas');
    
    const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
    
    const statusText = document.getElementById('status');
    
    const ui = document.getElementById('ui');
    const closeUiBtn = document.getElementById('closeUi');
    const countdownEl = document.getElementById('countdown');
    const popupEl = document.getElementById('popup');
    const previewImg = document.getElementById('previewImage');
    const closePopupBtn = document.getElementById('closePopup');
    const btnSave = document.getElementById('btnSave');

    let width = window.innerWidth;
    let height = window.innerHeight;
    
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    const textureCanvas = document.createElement('canvas');
    const textureCtx = textureCanvas.getContext('2d');

    let isBlowing = false;
    let blowX = width / 2, blowY = height / 2;
    let blowIntensity = 0;

    let targetX = 0, targetY = 0; 
    let brushX = undefined, brushY = undefined; 
    let lastBrushX = undefined, lastBrushY = undefined; 
    let isDrawingHand = false; 
    
    let clearScreenFrames = 0; 
    let isTakingPhoto = false;
    const droplets = [];

    closeUiBtn.addEventListener('click', () => {
        ui.classList.add('hidden');
    });

    closePopupBtn.addEventListener('click', () => {
        popupEl.classList.add('hidden');
        isTakingPhoto = false; 
    });

    btnSave.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = 'arte-no-vidro.png';
        link.href = previewImg.src;
        link.click();
        popupEl.classList.add('hidden');
        isTakingPhoto = false;
    });

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width; canvas.height = height;
        maskCanvas.width = width; maskCanvas.height = height;
        textureCanvas.width = width; textureCanvas.height = height;
        generateFogTexture();
    }
    window.addEventListener('resize', resize);
    
    function generateFogTexture() {
        textureCtx.clearRect(0, 0, width, height);
        textureCtx.fillStyle = 'rgba(230, 240, 245, 0.98)'; 
        textureCtx.fillRect(0, 0, width, height);
        
        const imgData = textureCtx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const noise = (Math.random() - 0.5) * 40; 
            data[i] = Math.min(255, Math.max(0, data[i] + noise));
            data[i+1] = Math.min(255, Math.max(0, data[i+1] + noise));
            data[i+2] = Math.min(255, Math.max(0, data[i+2] + noise));
        }
        textureCtx.putImageData(imgData, 0, 0);
    }

    function initMediaPipe() {
        const faceMesh = new FaceMesh({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`});
        faceMesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        faceMesh.onResults(onFaceResults);

        const hands = new Hands({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
        hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        hands.onResults(onHandResults);

        const camera = new Camera(video, {
            onFrame: async () => {
                if (!isTakingPhoto) { 
                    await faceMesh.send({image: video});
                    await hands.send({image: video});
                }
            },
            width: 1280, height: 720
        });
        camera.start();
    }

    function onFaceResults(results) {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
            const landmarks = results.multiFaceLandmarks[0];
            const topLip = landmarks[13], bottomLip = landmarks[14];
            const leftCorner = landmarks[78], rightCorner = landmarks[308];
            const verticalDist = Math.hypot(topLip.x - bottomLip.x, topLip.y - bottomLip.y);
            const horizontalDist = Math.hypot(leftCorner.x - rightCorner.x, leftCorner.y - rightCorner.y);
            
            if ((verticalDist / horizontalDist) > 0.35) {
                isBlowing = true;
                blowX = (1 - topLip.x) * width;
                blowY = topLip.y * height;
                blowIntensity = Math.min(1.0, blowIntensity + 0.08); 
            } else {
                isBlowing = false;
                blowIntensity = Math.max(0, blowIntensity - 0.05);
            }
        } else {
            isBlowing = false;
            blowIntensity = Math.max(0, blowIntensity - 0.05);
        }
    }

    function getDist(p1, p2) {
        return Math.hypot(p1.x - p2.x, p1.y - p2.y, p1.z - p2.z);
    }

    function getFingersState(landmarks) {
        const wrist = landmarks[0];
        const thumb = getDist(landmarks[4], wrist) > getDist(landmarks[3], wrist);
        const index = getDist(landmarks[8], wrist) > getDist(landmarks[6], wrist);
        const middle = getDist(landmarks[12], wrist) > getDist(landmarks[10], wrist);
        const ring = getDist(landmarks[16], wrist) > getDist(landmarks[14], wrist);
        const pinky = getDist(landmarks[20], wrist) > getDist(landmarks[18], wrist);

        return { thumb, index, middle, ring, pinky };
    }

    function onHandResults(results) {
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            
            if (results.multiHandLandmarks.length === 2 && !isTakingPhoto) {
                const label1 = results.multiHandedness[0].label;
                const label2 = results.multiHandedness[1].label;
                
                if (label1 !== label2) {
                    const state1 = getFingersState(results.multiHandLandmarks[0]);
                    const state2 = getFingersState(results.multiHandLandmarks[1]);
                    
                    const isL1 = state1.thumb && state1.index && !state1.middle && !state1.ring && !state1.pinky;
                    const isL2 = state2.thumb && state2.index && !state2.middle && !state2.ring && !state2.pinky;
                    
                    if (isL1 && isL2) {
                        startScreenshotSequence();
                        return; 
                    }
                }
            }

            const handLandmarks = results.multiHandLandmarks[0];
            const state = getFingersState(handLandmarks);
            const isOpenHand = state.thumb && state.index && state.middle && state.ring && state.pinky;
            
            if (isOpenHand) {
                clearScreenFrames++;
                if (clearScreenFrames > 12) { 
                    maskCtx.clearRect(0, 0, width, height);
                    brushX = undefined; 
                    clearScreenFrames = 0; 
                }
                isDrawingHand = false;
                return; 
            } else {
                clearScreenFrames = 0; 
            }

            isDrawingHand = state.index && !isOpenHand; 

            if (isDrawingHand) {
                const indexFingerTip = handLandmarks[8];
                targetX = (1 - indexFingerTip.x) * width;
                targetY = indexFingerTip.y * height;

                if (brushX === undefined) {
                    brushX = targetX;
                    brushY = targetY;
                    lastBrushX = targetX;
                    lastBrushY = targetY;
                }
            }

        } else {
            isDrawingHand = false;
            brushX = undefined;
            clearScreenFrames = 0; 
        }
    }

    function startScreenshotSequence() {
        isTakingPhoto = true;
        let count = 3;
        countdownEl.innerText = count;
        countdownEl.classList.remove('hidden');

        const timer = setInterval(() => {
            count--;
            if (count > 0) {
                countdownEl.innerText = count;
            } else {
                clearInterval(timer);
                countdownEl.classList.add('hidden');
                takeScreenshot();
            }
        }, 1000);
    }

    function takeScreenshot() {
        const snapCanvas = document.createElement('canvas');
        snapCanvas.width = width;
        snapCanvas.height = height;
        const snapCtx = snapCanvas.getContext('2d');

        snapCtx.save();
        snapCtx.translate(width, 0);
        snapCtx.scale(-1, 1);
        snapCanvas.width = video.videoWidth;
        snapCanvas.height = video.videoHeight;

        snapCtx.save();
        snapCtx.translate(video.videoWidth, 0);
        snapCtx.scale(-1, 1);
        snapCtx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        snapCtx.restore();

        snapCtx.drawImage(canvas, 0, 0, width, height, 0, 0, video.videoWidth, video.videoHeight);
        snapCtx.restore();

        snapCtx.drawImage(canvas, 0, 0);

        previewImg.src = snapCanvas.toDataURL('image/png');
        popupEl.classList.remove('hidden');
    }

    function wipe(x, y, prevX, prevY) {
        maskCtx.globalCompositeOperation = 'destination-out';
        maskCtx.lineCap = 'round'; 
        maskCtx.lineJoin = 'round';
        maskCtx.lineWidth = 35; 
        
        maskCtx.beginPath();
        maskCtx.moveTo(prevX, prevY);
        maskCtx.lineTo(x, y);
        maskCtx.stroke();
    }

    function spawnDroplet(x, y) {
        droplets.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y,
            size: Math.random() * 3 + 2,
            speed: Math.random() * 3 + 1.5,
            wobble: Math.random() * Math.PI
        });
    }

    function render() {
        if (!isTakingPhoto) {

            if (isDrawingHand && brushX !== undefined) {
                
                const ease = 0.6; 
                
                brushX += (targetX - brushX) * ease;
                brushY += (targetY - brushY) * ease;
                
                wipe(brushX, brushY, lastBrushX, lastBrushY);
                if (Math.random() < 0.03) spawnDroplet(brushX, brushY);
                
                lastBrushX = brushX;
                lastBrushY = brushY;
            } else {
                lastBrushX = undefined;
            }

            if (isBlowing && blowIntensity > 0) {
                maskCtx.globalCompositeOperation = 'source-over';
                const radius = 120 + (blowIntensity * 60);
                const grad = maskCtx.createRadialGradient(blowX, blowY, 0, blowX, blowY, radius);
                grad.addColorStop(0, `rgba(255, 255, 255, ${0.4 * blowIntensity})`);
                grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                maskCtx.fillStyle = grad;
                maskCtx.beginPath();
                maskCtx.arc(blowX, blowY, radius, 0, Math.PI * 2);
                maskCtx.fill();
            }

            maskCtx.globalCompositeOperation = 'destination-out';
            maskCtx.fillStyle = 'rgba(0, 0, 0, 0.0015)'; 
            maskCtx.fillRect(0, 0, width, height);

            for (let i = droplets.length - 1; i >= 0; i--) {
                let d = droplets[i];
                d.y += d.speed; d.wobble += 0.15; d.x += Math.sin(d.wobble) * 0.7; 
                maskCtx.beginPath();
                maskCtx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
                maskCtx.fill();
                if (d.y > height) droplets.splice(i, 1);
            }

            ctx.clearRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(maskCanvas, 0, 0);
            ctx.globalCompositeOperation = 'source-in';
            ctx.drawImage(textureCanvas, 0, 0);
        }

        requestAnimationFrame(render);
    }

    resize();
    initMediaPipe(); 
    
    setTimeout(() => {
        statusText.innerText = "PRONTO PARA USAR";
    }, 2000);
    
    render();
});