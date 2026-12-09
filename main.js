
// ========================================
// EMOTION TO EMOJI
// Facial Expression Recognition
// ========================================


// HTML elements

const camera = document.getElementById("camera");
const snapshot = document.getElementById("snapshot");

const startCameraButton = document.getElementById("startCamera");
const captureButton = document.getElementById("captureButton");
const analyzeButton = document.getElementById("analyzeButton");

const cameraStatus = document.getElementById("cameraStatus");
const modelStatus = document.getElementById("modelStatus");

const resultMessage = document.getElementById("resultMessage");
const predictionList = document.getElementById("predictionList");


// Variables

let cameraStream = null;
let imageCaptured = false;
let modelLoaded = false;


// Model location

const MODEL_URL =
    "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";


// Emotion and emoji mapping

const emotionEmojis = {

    happy: {
        name: "Happy",
        emoji: "😊"
    },

    sad: {
        name: "Sad",
        emoji: "😢"
    },

    angry: {
        name: "Angry",
        emoji: "😠"
    },

    surprised: {
        name: "Surprised",
        emoji: "😲"
    },

    fearful: {
        name: "Fearful",
        emoji: "😨"
    },

    disgusted: {
        name: "Disgusted",
        emoji: "🤢"
    },

    neutral: {
        name: "Neutral",
        emoji: "😐"
    }

};


// ========================================
// 1. LOAD FACIAL RECOGNITION MODELS
// ========================================

async function loadModels() {

    try {

        modelStatus.textContent =
            "Loading facial recognition models...";

        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);

        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);

        modelLoaded = true;

        modelStatus.textContent =
            "Recognition model loaded successfully.";

        analyzeButton.disabled = !imageCaptured;

    }

    catch (error) {

        console.error("Model loading error:", error);

        modelStatus.textContent =
            "Unable to load models. Check your internet connection and reload.";

    }

}


// Load models when the page starts

window.addEventListener("load", loadModels);


// ========================================
// 2. START CAMERA
// ========================================

startCameraButton.addEventListener("click", async function () {

    try {

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {

            throw new Error("Camera access is not supported.");

        }

        if (cameraStream) {

            cameraStream.getTracks().forEach(track => track.stop());

        }

        cameraStream = await navigator.mediaDevices.getUserMedia({

            video: {
                facingMode: "user"
            },

            audio: false

        });

        camera.srcObject = cameraStream;

        await camera.play();

        cameraStatus.textContent =
            "Camera is running.";

    }

    catch (error) {

        console.error(error);

        cameraStatus.textContent =
            "Camera access failed. Please check browser permissions.";

    }

});


// ========================================
// 3. CAPTURE IMAGE
// ========================================

captureButton.addEventListener("click", function () {

    if (!cameraStream || camera.readyState < 2) {

        alert("Please start the camera first.");

        return;

    }

    const context = snapshot.getContext("2d");

    snapshot.width = camera.videoWidth;
    snapshot.height = camera.videoHeight;

    context.drawImage(
        camera,
        0,
        0,
        snapshot.width,
        snapshot.height
    );

    imageCaptured = true;

    analyzeButton.disabled = !modelLoaded;

    resultMessage.textContent =
        "Image captured. Ready for analysis.";

    predictionList.innerHTML = "";

});


// ========================================
// 4. ANALYSE FACIAL EXPRESSIONS
// ========================================

analyzeButton.addEventListener("click", async function () {

    if (!imageCaptured) {

        alert("Please capture an image first.");

        return;

    }

    if (!modelLoaded) {

        alert("The recognition model is still loading.");

        return;

    }

    analyzeButton.disabled = true;

    resultMessage.textContent =
        "Analysing facial expression...";

    predictionList.innerHTML = "";

    try {

        // Detect face and predict facial expressions

        const detections = await faceapi
            .detectAllFaces(
                snapshot,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 320,
                    scoreThreshold: 0.5
                })
            )
            .withFaceExpressions();


        // Check whether a face was detected

        if (detections.length === 0) {

            resultMessage.textContent =
                "No face detected. Try another photograph with your face clearly visible.";

            return;

        }


        // Use the first detected face

        const expressions = detections[0].expressions;


        // Convert predictions into an array

        const predictions = Object.entries(expressions).map(
            ([emotion, confidence]) => {

                return {

                    emotion: emotion,

                    confidence: confidence,

                    ...emotionEmojis[emotion]

                };

            }
        );


        // Sort from highest to lowest confidence

        predictions.sort(
            (a, b) => b.confidence - a.confidence
        );


        // Select the two strongest predictions

        const topTwo = predictions.slice(0, 2);


        // Display results

        resultMessage.textContent =
            "Top two predicted facial expressions:";

        topTwo.forEach((prediction, index) => {

            const percentage =
                (prediction.confidence * 100).toFixed(1);

            const result = document.createElement("div");

            result.className = "prediction";

            const header = document.createElement("div");

            header.className = "prediction-header";

            const name = document.createElement("span");

            name.className = "expression";

            name.textContent =
                `${index + 1}. ${prediction.emoji} ${prediction.name}`;

            const score = document.createElement("span");

            score.className = "confidence";

            score.textContent = percentage + "%";

            header.appendChild(name);

            header.appendChild(score);


            // Confidence bar

            const background = document.createElement("div");

            background.className = "progress-background";

            const bar = document.createElement("div");

            bar.className = "progress-bar";

            bar.style.width = percentage + "%";

            background.appendChild(bar);

            result.appendChild(header);

            result.appendChild(background);

            predictionList.appendChild(result);

        });

    }

    catch (error) {

        console.error("Analysis error:", error);

        resultMessage.textContent =
            "Analysis failed. Please try again.";

    }

    finally {

        analyzeButton.disabled = false;

    }

});


// ========================================
// 5. STOP CAMERA WHEN LEAVING
// ========================================

window.addEventListener("beforeunload", function () {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => track.stop());

    }

});
