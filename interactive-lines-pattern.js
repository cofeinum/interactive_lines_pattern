/**
 * КОНФИГУРАЦИЯ ПАТТЕРНА
 */
const config = {
  angleDeg: 45,           // Угол наклона линий в градусах (от -90 до 90)
  spacing: 18,             // Расстояние между параллельными линиями (px)
  segmentStep: 4,         // Длина одного шага/сегмента (чем меньше, тем плавнее переход толщины)
  baseThickness: 1,      // Базовая толщина линий (px)
  maxThickness: 17,         // Максимальная толщина под курсором (px)
  lineColor: '#7eeff5', //'#ddd',    // Базовый цвет линий
  hoverColor: '#7eeff5',//'#ddd',   // Цвет утолщенных участков
  hoverRadius: 120,        // Радиус влияния курсора (px)
  easeSpeed: 0.15,          // Плавность анимации (от 0.05 до 1)
  canvasClassName: "continuousLinesCanvas",
};

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
canvas.className = config.canvasClassName;
Object.assign(canvas.style, {
  position: 'fixed',
  top: '0',
  left: '0',
  width: '100vw',
  height: '100vh',
  zIndex: '0',
  pointerEvents: 'none',
});
document.body.appendChild(canvas);

let width, height;
let segments = [];
const mouse = { x: -1000, y: -1000 };

// Класс небольшого сегмента, из которых собирается непрерывная линия
class LineSegment {
  constructor(x1, y1, x2, y2) {
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    // Центр сегмента для расчета расстояния до курсора
    this.cx = (x1 + x2) / 2;
    this.cy = (y1 + y2) / 2;
    this.currentThickness = config.baseThickness;
  }

  update() {
    const dx = mouse.x - this.cx;
    const dy = mouse.y - this.cy;
    const distance = Math.sqrt(dx * dx + dy * dy);

    let targetThickness = config.baseThickness;

    if (distance < config.hoverRadius) {
      const factor = 1 - (distance / config.hoverRadius);
      const smoothFactor = Math.sin(factor * (Math.PI / 2));
      targetThickness = config.baseThickness + ((config.maxThickness - config.baseThickness) * smoothFactor);
    }

    this.currentThickness += (targetThickness - this.currentThickness) * config.easeSpeed;
  }

  draw() {
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);

    ctx.lineWidth = this.currentThickness;
    // Скругленные края на стыках делают линию визуально полностью монолитной
    ctx.lineCap = 'round';
    
    ctx.strokeStyle = this.currentThickness > config.baseThickness + 0.2
      ? config.hoverColor
      : config.lineColor;

    ctx.stroke();
  }
}

// Генерация непрерывных линий под любым углом
function buildLines() {
  segments = [];
  const angleRad = (config.angleDeg * Math.PI) / 180;
  
  // Вектор направления вдоль линии
  const dirX = Math.cos(angleRad);
  const dirY = Math.sin(angleRad);
  
  // Перпендикулярный вектор (для отступа между соседними линиями)
  const perpX = -dirY;
  const perpY = dirX;

  // Берем диагональ экрана, чтобы при любом повороте линии покрывали весь холст без пустых углов
  const diagonal = Math.hypot(width, height);
  const centerX = width / 2;
  const centerY = height / 2;

  const lineCount = Math.ceil(diagonal / config.spacing);
  const stepCount = Math.ceil(diagonal / config.segmentStep);

  for (let i = -lineCount; i <= lineCount; i++) {
    // Базовая точка на перпендикуляре от центра экрана
    const baseX = centerX + perpX * (i * config.spacing);
    const baseY = centerY + perpY * (i * config.spacing);

    for (let j = -stepCount; j < stepCount; j++) {
      const x1 = baseX + dirX * (j * config.segmentStep);
      const y1 = baseY + dirY * (j * config.segmentStep);
      const x2 = baseX + dirX * ((j + 1) * config.segmentStep);
      const y2 = baseY + dirY * ((j + 1) * config.segmentStep);

      // Отбрасываем сегменты, которые находятся далеко за пределами экрана (оптимизация)
      const margin = config.maxThickness + 20;
      if (
        (x1 < -margin && x2 < -margin) ||
        (x1 > width + margin && x2 > width + margin) ||
        (y1 < -margin && y2 < -margin) ||
        (y1 > height + margin && y2 > height + margin)
      ) {
        continue;
      }

      segments.push(new LineSegment(x1, y1, x2, y2));
    }
  }
}

// Инициализация холста
function init() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.scale(dpr, dpr);

  buildLines();
}

// Цикл отрисовки
function animate() {
  ctx.clearRect(0, 0, width, height);

  for (let i = 0; i < segments.length; i++) {
    segments[i].update();
    segments[i].draw();
  }

  requestAnimationFrame(animate);
}

// События мыши и окна
window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

window.addEventListener('mouseleave', () => {
  mouse.x = -1000;
  mouse.y = -1000;
});

window.addEventListener('resize', init);

// Запуск
init();
animate();