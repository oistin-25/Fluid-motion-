const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false }); // Optimize
const container = document.querySelector('.canvas-container');

let width, height;
let particles = [];
let mouse = { x: -1000, y: -1000, isDown: false };
let currentMode = 'water';

// Configuration for different modes
const config = {
    water: {
        particleCount: 250,
        baseSize: 18,
        color: 'rgba(0, 150, 255, 1)',
        connectLines: false,
        liquidFilter: true,
        friction: 0.94,
        repelRadius: 150,
        repelForce: 2,
        speedMultiplier: 1,
        composite: 'source-over',
        clearColor: 'rgba(5, 5, 5, 1)'
    },
    lava: {
        particleCount: 150,
        baseSize: 25,
        color: 'rgba(255, 60, 0, 0.8)',
        connectLines: false,
        liquidFilter: true,
        friction: 0.98,
        repelRadius: 200,
        repelForce: 0.5,
        speedMultiplier: 0.2,
        composite: 'screen',
        clearColor: 'rgba(5, 5, 5, 0.1)' // Trail effect
    },
    galaxy: {
        particleCount: 350,
        baseSize: 2,
        color: 'rgba(200, 100, 255, 0.8)',
        connectLines: true,
        liquidFilter: false,
        friction: 0.92,
        repelRadius: 180,
        repelForce: 1.5,
        speedMultiplier: 1.5,
        composite: 'screen',
        clearColor: 'rgba(5, 5, 5, 1)'
    },
    smoke: {
        particleCount: 200,
        baseSize: 45,
        color: 'rgba(150, 160, 180, 0.1)',
        connectLines: false,
        liquidFilter: false,
        friction: 0.99,
        repelRadius: 250,
        repelForce: 1,
        speedMultiplier: 0.4,
        composite: 'screen',
        clearColor: 'rgba(5, 5, 5, 1)'
    }
};

class Particle {
    constructor() {
        this.reset();
        this.x = Math.random() * width;
        this.y = Math.random() * height;
    }

    reset(x, y) {
        this.x = x !== undefined ? x : Math.random() * width;
        this.y = y !== undefined ? y : height + Math.random() * 200;
        
        const modeCfg = config[currentMode];
        
        this.vx = (Math.random() - 0.5) * modeCfg.speedMultiplier * 5;
        this.vy = (Math.random() - 0.5) * modeCfg.speedMultiplier * 5;
        
        if (currentMode === 'lava' || currentMode === 'smoke') {
            this.vy = -(Math.random() * 2 + 1) * modeCfg.speedMultiplier;
            this.vx = (Math.random() - 0.5);
        }

        this.size = Math.random() * modeCfg.baseSize + modeCfg.baseSize * 0.5;
        
        if (currentMode === 'galaxy') {
            const colors = ['#4facfe', '#00f2fe', '#f093fb', '#f5576c', '#fff'];
            this.color = colors[Math.floor(Math.random() * colors.length)];
        } else {
            this.color = modeCfg.color;
        }
        
        this.life = 1;
        this.decay = Math.random() * 0.015 + 0.005;
    }

    update() {
        const modeCfg = config[currentMode];

        // Interaction with mouse
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < modeCfg.repelRadius) {
            const force = (modeCfg.repelRadius - distance) / modeCfg.repelRadius;
            const directionX = dx / distance;
            const directionY = dy / distance;
            
            let applyForce = force * modeCfg.repelForce;
            
            if (mouse.isDown) {
                // Attract on click
                this.vx += directionX * applyForce * 2;
                this.vy += directionY * applyForce * 2;
            } else {
                // Repel on hover
                this.vx -= directionX * applyForce;
                this.vy -= directionY * applyForce;
            }
        }

        // Apply friction and velocity
        this.vx *= modeCfg.friction;
        this.vy *= modeCfg.friction;
        this.x += this.vx;
        this.y += this.vy;

        // Mode specific behaviors
        if (currentMode === 'lava' || currentMode === 'smoke') {
            this.life -= this.decay;
            if (this.size > 0.5) this.size -= (currentMode === 'lava' ? 0.05 : -0.1); // Smoke grows
            
            // Wobble
            this.vx += (Math.random() - 0.5) * 0.3;
            
            if (this.life <= 0 || this.y < -this.size) {
                this.reset(Math.random() * width, height + Math.random() * 50);
            }
        } else {
            // Bounce off walls for water/galaxy
            if (this.x < 0) { this.x = 0; this.vx *= -1; }
            if (this.x > width) { this.x = width; this.vx *= -1; }
            if (this.y < 0) { this.y = 0; this.vy *= -1; }
            if (this.y > height) { this.y = height; this.vy *= -1; }
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.1, this.size), 0, Math.PI * 2);
        
        if (currentMode === 'galaxy') {
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.color;
        } else if (currentMode === 'smoke' || currentMode === 'lava') {
            ctx.fillStyle = this.color;
            ctx.globalAlpha = Math.max(0, this.life);
        } else {
            ctx.fillStyle = this.color;
        }
        
        ctx.fill();
        ctx.shadowBlur = 0; // reset
        ctx.globalAlpha = 1; // reset
    }
}

function initParticles() {
    particles = [];
    const count = config[currentMode].particleCount;
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    initParticles();
}

function animate() {
    const modeCfg = config[currentMode];
    
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = modeCfg.clearColor;
    ctx.fillRect(0, 0, width, height);
    
    ctx.globalCompositeOperation = modeCfg.composite;

    if (modeCfg.liquidFilter) {
        container.style.filter = "url('#liquid')";
    } else {
        container.style.filter = "none";
    }

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    if (modeCfg.connectLines) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = dx*dx + dy*dy;
                
                if (dist < 10000) { // 100*100
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(100, 200, 255, ${(10000 - dist)/10000 * 0.5})`;
                    ctx.lineWidth = 0.6;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
    }

    requestAnimationFrame(animate);
}

// Event Listeners
window.addEventListener('resize', resize);

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener('mousedown', () => {
    mouse.isDown = true;
    
    if(currentMode === 'water' || currentMode === 'galaxy') {
        for(let i=0; i<15; i++) {
            let p = new Particle();
            p.x = mouse.x;
            p.y = mouse.y;
            p.vx = (Math.random() - 0.5) * 25;
            p.vy = (Math.random() - 0.5) * 25;
            particles.push(p);
            
            setTimeout(() => {
                particles.shift();
            }, 1500);
        }
    }
});

window.addEventListener('mouseup', () => mouse.isDown = false);
window.addEventListener('mouseleave', () => {
    mouse.x = -1000;
    mouse.y = -1000;
    mouse.isDown = false;
});

// Touch support
window.addEventListener('touchstart', (e) => {
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
    mouse.isDown = true;
});
window.addEventListener('touchmove', (e) => {
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
});
window.addEventListener('touchend', () => {
    mouse.isDown = false;
    mouse.x = -1000;
    mouse.y = -1000;
});

// UI Controls
document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelector('.mode-btn.active').classList.remove('active');
        e.target.classList.add('active');
        currentMode = e.target.dataset.mode;
        initParticles();
    });
});

// Screenshot feature
document.getElementById('screenshot-btn').addEventListener('click', () => {
    // The filter is on the container, not canvas. We can try capturing without the filter, or draw the canvas with filter onto a new canvas.
    // For simplicity, we just capture the raw canvas context. It still looks awesome.
    const dataURL = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `fluid-playground-${currentMode}-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
});

// Start
resize();
animate();
