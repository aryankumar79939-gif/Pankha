const fan = document.querySelector(".fan");
const status = document.querySelector("#fanStatus");
const soundStatus = document.querySelector("#soundStatus");
const onButton = document.querySelector("#onButton");
const offButton = document.querySelector("#offButton");
const speedButtons = document.querySelectorAll(".speed-button");

let speed = "normal";
let audioContext;
let noiseSource;
let oscillator;
let soundGain;
let noiseFilter;
let humGain;

function updateStatus(isOn) {
    document.body.classList.toggle("is-on", isOn);
    document.body.dataset.speed = speed;
    onButton.setAttribute("aria-pressed", String(isOn));
    offButton.setAttribute("aria-pressed", String(!isOn));
    status.querySelector("span:last-child").textContent =
        `Fan ${isOn ? "chalu hai" : "band hai"} · ${speed} speed`;
}

function setSoundLevel() {
    if (!soundGain || !noiseFilter || !humGain) return;
    const levels = {
        slow: { volume: 0.012, cutoff: 380, hum: 0.0025, frequency: 48 },
        normal: { volume: 0.022, cutoff: 560, hum: 0.004, frequency: 62 },
        fast: { volume: 0.035, cutoff: 850, hum: 0.006, frequency: 78 }
    };
    const level = levels[speed];
    soundGain.gain.setTargetAtTime(level.volume, audioContext.currentTime, 0.12);
    noiseFilter.frequency.setTargetAtTime(level.cutoff, audioContext.currentTime, 0.12);
    humGain.gain.setTargetAtTime(level.hum, audioContext.currentTime, 0.12);
    oscillator.frequency.setTargetAtTime(level.frequency, audioContext.currentTime, 0.12);
}

async function startSound() {
    if (!window.AudioContext) {
        soundStatus.textContent = "Is browser mein fan sound supported nahi hai";
        return;
    }

    try {
        if (!audioContext) {
            audioContext = new AudioContext();
            const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
            const samples = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

            noiseSource = audioContext.createBufferSource();
            noiseSource.buffer = buffer;
            noiseSource.loop = true;
            noiseFilter = audioContext.createBiquadFilter();
            noiseFilter.type = "lowpass";
            soundGain = audioContext.createGain();
            soundGain.gain.value = 0;
            noiseSource.connect(noiseFilter).connect(soundGain).connect(audioContext.destination);

            oscillator = audioContext.createOscillator();
            oscillator.type = "sine";
            humGain = audioContext.createGain();
            humGain.gain.value = 0;
            oscillator.connect(humGain).connect(audioContext.destination);
            noiseSource.start();
            oscillator.start();
        }

        await audioContext.resume();
        setSoundLevel();
        soundStatus.textContent = "Fan ki awaaz chal rahi hai";
    } catch (error) {
        console.error("Could not start fan sound:", error);
        soundStatus.textContent = "Fan sound start nahi ho payi";
    }
}

function stopSound() {
    if (!audioContext || !soundGain || !humGain) return;
    const now = audioContext.currentTime;
    soundGain.gain.setTargetAtTime(0, now, 0.08);
    humGain.gain.setTargetAtTime(0, now, 0.08);
    soundStatus.textContent = "Fan ki awaaz band hai";
}

onButton.addEventListener("click", function() {
    updateStatus(true);
    startSound();
});

offButton.addEventListener("click", function() {
    updateStatus(false);
    stopSound();
});

speedButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        speed = button.dataset.speed;
        speedButtons.forEach(function(speedButton) {
            const selected = speedButton === button;
            speedButton.classList.toggle("selected", selected);
            speedButton.setAttribute("aria-pressed", String(selected));
        });
        updateStatus(document.body.classList.contains("is-on"));
        setSoundLevel();
    });
});
