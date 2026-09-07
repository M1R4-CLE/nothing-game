class DoNothingGame {
    constructor() {
        this.clickCount = 0;
        this.objectClicks = {};
        this.startTime = Date.now();
        this.timerInterval = null;
        this.messages = [];
        this.downloadHistory = [];
        this.secretTriggered = false;
        
        this.objects = document.querySelectorAll('.object');
        this.messageElement = document.getElementById('message');
        this.clickCounter = document.getElementById('click-counter');
        this.timerElement = document.getElementById('timer');
        this.notificationElement = document.getElementById('notification');
        this.muteBtn = document.getElementById('mute-btn');
        this.isMuted = false;
        
        // Initialize Audio Context for sound effects
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        this.init();
    }
    
    init() {
        this.startTimer();
        this.setupEventListeners();
        this.showMessage('Welcome. Do nothing. Really.');
        this.spawnRandomThing();
        
        // Easter egg: if user hovers over everything
        let hoverCount = 0;
        this.objects.forEach(obj => {
            obj.addEventListener('mouseenter', () => {
                hoverCount++;
                if (hoverCount >= 5) {
                    this.showNotification('👀 Stop looking at everything.');
                    hoverCount = 0;
                }
            });
        });
    }

    spawnRandomThing() {
        setInterval(() => {
            const things = ['✨', '🍂', '🎈', '👻', '🛸', '🍕', '🎲', '🎵'];
            const thing = document.createElement('div');
            thing.textContent = things[Math.floor(Math.random() * things.length)];
            thing.style.position = 'absolute';
            thing.style.left = `${Math.random() * 90}%`;
            thing.style.top = `-50px`;
            thing.style.fontSize = `${Math.random() * 20 + 20}px`;
            thing.style.pointerEvents = 'none'; // So it doesn't block clicks
            thing.style.transition = 'top 5s linear, left 5s ease-in-out, transform 5s linear';
            thing.style.opacity = '0.6';
            thing.style.zIndex = '5';
            
            document.getElementById('room').appendChild(thing);
            
            // animate falling down
            setTimeout(() => {
                thing.style.top = '120%';
                thing.style.left = `${parseFloat(thing.style.left) + (Math.random() * 20 - 10)}%`;
                thing.style.transform = `rotate(${Math.random() * 360}deg)`;
            }, 50);
            
            // cleanup after falling
            setTimeout(() => thing.remove(), 5000);
        }, 2500); // Spawns a new random thing every 2.5 seconds
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const hours = String(Math.floor(elapsed / 3600)).padStart(2, '0');
            const minutes = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
            const seconds = String(elapsed % 60).padStart(2, '0');
            this.timerElement.textContent = `⏱️ ${hours}:${minutes}:${seconds}`;
            
            // Play a loud ticking sound
            this.playSound(600, 'triangle', 0.05, 0.8);
        }, 1000);
    }
    
    setupEventListeners() {
        this.muteBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // prevent room click
            this.isMuted = !this.isMuted;
            this.muteBtn.textContent = this.isMuted ? '🔇' : '🔊';
        });

        this.objects.forEach(obj => {
            obj.addEventListener('click', (e) => this.handleClick(e));
            obj.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
        });
        
        // Click anywhere in room
        document.getElementById('room').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.handleRoomClick(e);
            }
        });
    }
    
    playSound(freq, type, duration, volume = 1.0) {
        if (!this.audioCtx || this.isMuted) return;
        
        // Resume context if suspended (browser autoplay policy)
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        
        const oscillator = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
        oscillator.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
        oscillator.start();
        
        // Smooth fade out
        gainNode.gain.setValueAtTime(volume, this.audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, this.audioCtx.currentTime + duration);
        oscillator.stop(this.audioCtx.currentTime + duration);
    }
    
    createClickEffect(e, element) {
        const circle = document.createElement('span');
        const diameter = Math.max(element.clientWidth, element.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - element.getBoundingClientRect().left - radius}px`;
        circle.style.top = `${e.clientY - element.getBoundingClientRect().top - radius}px`;
        circle.classList.add('ripple');

        const ripple = element.getElementsByClassName('ripple')[0];
        if (ripple) {
            ripple.remove();
        }

        element.appendChild(circle);
        
        element.classList.remove('click-effect');
        void element.offsetWidth; // trigger reflow
        element.classList.add('click-effect');
        
        setTimeout(() => circle.remove(), 600);
        
        // Play sound
        this.playSound(440, 'sine', 0.2); // Play a soft beep
    }

    handleClick(e) {
        const obj = e.currentTarget;
        const type = obj.dataset.type;
        
        this.createClickEffect(e, obj);
        
        if (type === 'video') {
            window.open("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "_blank");
            this.showMessage("Never gonna give you up...");
            return;
        }
        
        if (type === 'file') {
            const a = document.createElement('a');
            a.href = 'files/Do.vbs';
            a.download = 'Do.vbs';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            this.showMessage("File downloaded. Probably shouldn't open it.");
            return;
        }
        
        // Prevent clicking after certain events
        if (this.clickCount > 50 && !this.secretTriggered) {
            this.triggerSecret();
            return;
        }
        
        this.clickCount++;
        this.updateClickCounter();
        
        // Track individual object clicks
        if (!this.objectClicks[type]) {
            this.objectClicks[type] = 0;
        }
        this.objectClicks[type]++;
        
        if (this.objectClicks[type] > 5) {
            this.showMessage(`You seem very interested in the ${type}.`);
        } else {
            this.showMessage(`You touched the ${type}. Please stop.`);
        }
    }
    
    handleDoubleClick(e) {
        this.showMessage(`Double clicking won't help.`);
        this.playSound(200, 'sawtooth', 0.3); // Aggressive sound
    }
    
    handleRoomClick(e) {
        this.showMessage(`Stop clicking the room.`);
        this.playSound(300, 'square', 0.15); // Different sound for room
        
        // ripple effect for room
        const room = document.getElementById('room');
        const circle = document.createElement('span');
        const diameter = Math.max(room.clientWidth, room.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - room.getBoundingClientRect().left - radius}px`;
        circle.style.top = `${e.clientY - room.getBoundingClientRect().top - radius}px`;
        circle.classList.add('ripple');

        room.appendChild(circle);
        setTimeout(() => circle.remove(), 600);
    }
    
    updateClickCounter() {
        this.clickCounter.textContent = `Clicks: ${this.clickCount}`;
    }
    
    showMessage(msg) {
        this.messageElement.textContent = msg;
    }
    
    showNotification(msg) {
        this.notificationElement.textContent = msg;
        this.notificationElement.style.display = 'block';
        setTimeout(() => {
            this.notificationElement.style.display = 'none';
        }, 3000);
    }
    
    triggerSecret() {
        this.secretTriggered = true;
        this.showMessage("Okay, you win. There's nothing here.");
        document.body.style.backgroundColor = "#ff0000";
        this.playSound(100, 'sawtooth', 1.0);
        setTimeout(() => {
            document.body.style.backgroundColor = "";
        }, 500);
    }
}