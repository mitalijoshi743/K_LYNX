const canvas = document.getElementById("networkCanvas");
const ctx = canvas.getContext("2d");

let W, H;
let nodes = [];
let animationFrame;

/* ===============================
   Resize Canvas
================================= */
function resizeCanvas() {
    W = canvas.offsetWidth;
    H = canvas.offsetHeight;

    canvas.width = W;
    canvas.height = H;

    createNodes();
}

/* ===============================
   Create Nodes
================================= */
function createNodes() {
    nodes = [];

    for (let i = 0; i < 40; i++) {
        nodes.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4,
            r: Math.random() * 3 + 2,
            pulse: Math.random() * Math.PI * 2,
            color:
                Math.random() > 0.6
                    ? "#00C8FF"
                    : Math.random() > 0.5
                        ? "#0080FF"
                        : "#00FFB2",
        });
    }
}

/* ===============================
   Draw Animation
================================= */
function draw() {
    ctx.clearRect(0, 0, W, H);

    // Move nodes
    nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0 || n.x > W) n.vx *= -1;
        if (n.y < 0 || n.y > H) n.vy *= -1;

        n.pulse += 0.02;
    });

    // Draw connections
    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 130) {
                const alpha = (1 - dist / 130) * 0.35;

                ctx.beginPath();
                ctx.moveTo(nodes[i].x, nodes[i].y);
                ctx.lineTo(nodes[j].x, nodes[j].y);
                ctx.strokeStyle = `rgba(0, 200, 255, ${alpha})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }

    // Draw nodes with pulse glow
    nodes.forEach((n) => {
        const glow = (Math.sin(n.pulse) + 1) * 0.5;

        // Outer glow
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + glow * 2, 0, Math.PI * 2);

        if (n.color === "#00C8FF") {
            ctx.fillStyle = `rgba(0, 200, 255, ${0.1 + glow * 0.1})`;
        } else if (n.color === "#0080FF") {
            ctx.fillStyle = `rgba(0, 128, 255, ${0.1 + glow * 0.1})`;
        } else {
            ctx.fillStyle = `rgba(0, 255, 178, ${0.1 + glow * 0.1})`;
        }

        ctx.fill();

        // Core node
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.fill();
    });

    animationFrame = requestAnimationFrame(draw);
}

/* ===============================
   Init
================================= */
function init() {
    resizeCanvas();
    draw();
}

window.addEventListener("resize", resizeCanvas);
init();