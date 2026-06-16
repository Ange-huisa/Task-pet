// Estado Lógico del Sistema de Juego
let xp = 0;
let food = 0;
let tasks = {};
let selectedDay = null;

// Configuración del Reloj de Enfoque (Pomodoro)
let pomoMinutes = 25;
let pomoSeconds = 0;
let pomoTimerId = null;
let isPomoRunning = false;

// Captura de Elementos de la Interfaz
const welcome = document.getElementById('welcome');
const register = document.getElementById('register');
const app = document.getElementById('app');
const username = document.getElementById('username');
const password = document.getElementById('password');
const calendar = document.getElementById('calendar');
const selected = document.getElementById('selected');
const taskName = document.getElementById('taskName');
const type = document.getElementById('type');
const priority = document.getElementById('priority');
const taskList = document.getElementById('taskList');
const petBig = document.getElementById('petBig');
const petMood = document.getElementById('petMood');
const toastContainer = document.getElementById('toast-container');
const pomoDisplay = document.getElementById('pomoDisplay');
const btnStartPomo = document.getElementById('btnStartPomo');

// --- MOTOR DE SONIDO CHIP (SINTETIZADOR DE AUDIO NATIVO) ---
function playAudioPulse(mode) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);

        if (mode === 'success') {
            osc.type = 'sine'; osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1174.66, audioCtx.currentTime + 0.15);
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            osc.start(); osc.stop(audioCtx.currentTime + 0.3);
        } else if (mode === 'eat') {
            osc.type = 'triangle'; osc.frequency.setValueAtTime(160, audioCtx.currentTime);
            osc.frequency.linearRampToValueAtTime(320, audioCtx.currentTime + 0.08);
            osc.frequency.linearRampToValueAtTime(110, audioCtx.currentTime + 0.15);
            gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.16);
            osc.start(); osc.stop(audioCtx.currentTime + 0.16);
        }
    } catch(e) { console.log("AudioContext deshabilitado en el cliente."); }
}

// Emisor de Avisos Flotantes (Toasts)
function createNotification(text) {
    const toast = document.createElement('div');
    toast.className = 'toast'; toast.textContent = text;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px) translateX(-50%) scale(0.9)';
        setTimeout(() => toast.remove(), 400);
    }, 2800);
}

// Control de Flujo de Pantallas
function showRegister() { welcome.classList.add('hidden'); register.classList.remove('hidden'); }

function registerUser() {
    if (!username.value.trim() || !password.value.trim()) { createNotification('⚠️ Ingresa datos de acceso válidos'); return; }
    register.classList.add('hidden'); app.classList.remove('hidden');
    createNotification(`✨ ¡Bienvenido al Reino, ${username.value}! 💞`);
    generateCalendar();
}

// Generador de Calendario Dinámico
function generateCalendar() {
    calendar.innerHTML = '';
    for (let i = 1; i <= 31; i++) {
        let dayBox = document.createElement('div'); dayBox.className = 'day'; dayBox.textContent = i;
        dayBox.onclick = () => {
            document.querySelectorAll('.day').forEach(item => item.classList.remove('selected-day-style'));
            dayBox.classList.add('selected-day-style');
            selectedDay = i; selected.textContent = 'Día ' + i; renderTasks();
        };
        calendar.appendChild(dayBox);
    }
}

// Operaciones de Tareas e Inyección Estructural
function addTask() {
    if (!selectedDay) { createNotification('📅 Selecciona un día del calendario'); return; }
    if (!taskName.value.trim()) { createNotification('✍️ Escribe el nombre de la actividad'); return; }
    
    if (!tasks[selectedDay]) tasks[selectedDay] = [];
    
    tasks[selectedDay].push({
        name: taskName.value.trim(),
        type: type.value,
        priority: priority.value,
        done: false
    });
    
    taskName.value = '';
    createNotification('💖 ¡Misión guardada perfectamente!');
    renderTasks();
}

function renderTasks() {
    taskList.innerHTML = ''; const currentDayList = tasks[selectedDay] || [];
    if (currentDayList.length === 0) { 
        taskList.innerHTML = '<p style="text-align:center; color:#6e6a85; font-size:1rem; padding:25px; font-weight:500;">No hay misiones asignadas hoy ✨</p>'; 
        return; 
    }
    
    currentDayList.forEach((t) => {
        let li = document.createElement('li'); li.className = 'task-item ' + (t.priority === 'Urgente' ? 'urgente' : '');
        let badgeIcon = t.priority === 'Urgente' ? '🔴' : '🟢'; let statusIcon = t.done ? '🌸' : '💤';
        li.innerHTML = `<div><span style="${t.done ? 'text-decoration: line-through; opacity: 0.35;' : ''}">${statusIcon} <strong>${t.name}</strong></span><span class="task-meta">${badgeIcon} ${t.type}</span></div>`;
        
        if (!t.done) {
            let doneBtn = document.createElement('button'); doneBtn.textContent = 'Cumplir ✨';
            doneBtn.onclick = () => {
                let fileUploader = document.createElement('input'); fileUploader.type = 'file';
                fileUploader.onchange = () => {
                    if (fileUploader.files.length > 0) {
                        t.done = true; xp += 20; food += 1;
                        playAudioPulse('success'); refreshPetState(); renderTasks();
                        createNotification('🎉 ¡Evidencia validada con éxito! +1 Dulce 🍬');
                    }
                };
                fileUploader.click();
            };
            li.appendChild(doneBtn);
        } else {
            let labelDone = document.createElement('span'); labelDone.textContent = '✨ Listo'; labelDone.style.color = 'var(--neon-pink)'; labelDone.style.fontWeight = 'bold'; li.appendChild(labelDone);
        }
        taskList.appendChild(li);
    });
}

// Sistema de Alimentación de la Mascota
function feedPet() {
    if (food <= 0) { createNotification('😿 ¡No te quedan dulces! Cumple misiones de tu calendario 🍬'); return; }
    food--; xp += 30;
    playAudioPulse('eat');
    
    petBig.textContent = '🙀'; petBig.classList.add('eating-anim');
    createNotification('🍲 ¡Tu guardián devora su bocadillo feliz! +30 XP 💖');
    
    setTimeout(() => {
        petBig.textContent = '😼';
        setTimeout(() => { petBig.classList.remove('eating-anim'); refreshPetState(); }, 1200);
    }, 600);
}

// Reloj Pomodoro de Concentración
function togglePomodoro() {
    if (isPomoRunning) {
        clearInterval(pomoTimerId); isPomoRunning = false;
        btnStartPomo.textContent = 'Reanudar Enfoque 🚀';
        refreshPetState();
    } else {
        isPomoRunning = true; btnStartPomo.textContent = 'Pausar Reloj ⏸️';
        petBig.textContent = '🐱‍💻'; 
        petMood.textContent = '⏱️ ¡Shhh! Estamos trabajando en máxima concentración...';
        
        pomoTimerId = setInterval(() => {
            if (pomoSeconds === 0) {
                if (pomoMinutes === 0) {
                    clearInterval(pomoTimerId); isPomoRunning = false;
                    food += 1; xp += 40; pomoMinutes = 25; pomoSeconds = 0;
                    playAudioPulse('success'); refreshPetState();
                    btnStartPomo.textContent = 'Iniciar Enfoque 🚀';
                    createNotification('🏆 ¡Extraordinario! Completaste el ciclo de estudio. +1 Dulce 🍬');
                    return;
                }
                pomoMinutes--; pomoSeconds = 59;
            } else { pomoSeconds--; }
            
            let mDisplay = pomoMinutes < 10 ? '0' + pomoMinutes : pomoMinutes;
            let sDisplay = pomoSeconds < 10 ? '0' + pomoSeconds : pomoSeconds;
            pomoDisplay.textContent = `${mDisplay}:${sDisplay}`;
        }, 1000);
    }
}

function resetPomodoro() {
    clearInterval(pomoTimerId); isPomoRunning = false;
    pomoMinutes = 25; pomoSeconds = 0; pomoDisplay.textContent = "25:00";
    btnStartPomo.textContent = 'Iniciar Enfoque 🚀'; refreshPetState();
}

// Máquina de Estados (Evolución por Rangos Numéricos)
function refreshPetState() {
    if (isPomoRunning) return;
    let character = '🐱', message = '¡Hagamos magia hoy!';
    
    if (xp < 60) { message = '¡Listos para dar nuestro primer paso cósmico! 🐾'; }
    else if (xp < 150) { character = '😸'; message = '¡Me encanta ver cómo avanzas con tus metas! ✨'; }
    else if (xp < 300) { character = '😺'; message = '¡Tu enfoque hoy está en un nivel superior! 💖'; }
    else if (xp < 500) { character = '😻'; message = '¡Eres la persona más productiva del reino! 😍'; }
    else { character = '🦄'; message = '¡Espectacular! Hemos alcanzado el estado de divinidad mágica. 🎉'; }
    
    petBig.textContent = character; petMood.textContent = message;
    document.getElementById('xp').textContent = xp;
    document.getElementById('food').textContent = food;
}