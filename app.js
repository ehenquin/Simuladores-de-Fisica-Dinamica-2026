/**
 * SIMULADORES DE FÍSICA - DINÁMICA 2026
 * Autor: Dr. Eduardo R. Henquín (Versión original Excel 2005)
 * Implementación Web: 2026
 */

"use strict";

// =============================================================================
// 1. ESTADO GLOBAL
// =============================================================================

const state = {
    currentSection: 'inicio',
    plano: {
        p: 100,      // Peso (N)
        theta: 30,   // Ángulo (grados)
        mu: 0.30,    // Coeficiente de rozamiento
        g: 9.81,     // Gravedad (m/s²)
        results: {}  // Cálculos actuales
    },
    resorte: {
        p: 100,      // Peso (N)
        k: 200,      // Constante (N/m)
        a: 0.20,     // Amplitud (m)
        g: 9.81,     // Gravedad (m/s²)
        tMax: 10,    // Tiempo total
        tEval: 0,    // Tiempo actual
        isPlaying: false,
        results: {}
    },
    pendulo: {
        p: 100,      // Peso (N)
        l: 2.0,      // Longitud (m)
        theta0: 10,  // Ángulo inicial (grados)
        g: 9.81,     // Gravedad (m/s²)
        tMax: 10,    // Tiempo total
        tEval: 0,    // Tiempo actual
        isPlaying: false,
        results: {}
    }
};

// =============================================================================
// 2. NAVEGACIÓN Y UTILIDADES
// =============================================================================

function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.app-section');
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    const switchSection = (hash) => {
        const id = hash.replace('#', '') || 'inicio';
        state.currentSection = id;

        sections.forEach(sec => {
            sec.classList.toggle('hidden', sec.id !== id);
        });

        navLinks.forEach(link => {
            const linkId = link.getAttribute('href').replace('#', '');
            link.classList.toggle('active', linkId === id);
        });

        navMenu.classList.remove('open');
        window.scrollTo(0, 0);

        if (id === 'plano-inclinado') {
            updatePlanoInclinado();
        } else if (id === 'resorte-vertical') {
            updateResorteVertical();
        } else if (id === 'pendulo-simple') {
            updatePenduloSimple();
        }
    };

    window.addEventListener('hashchange', () => switchSection(location.hash));
    
    navToggle.addEventListener('click', () => {
        navMenu.classList.toggle('open');
    });

    switchSection(location.hash);
}

function syncInputs(idPrefix, idKey, stateObj, stateKey, callback) {
    const slider = document.getElementById(`${idPrefix}-${idKey}-slider`);
    const num = document.getElementById(`${idPrefix}-${idKey}-num`);

    if (!slider || !num) return;

    const applyValue = (val) => {
        val = parseFloat(val);
        if (isNaN(val)) return;

        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        val = Math.max(min, Math.min(max, val));

        slider.value = val;
        num.value = val;
        stateObj[stateKey] = val;
        callback();
    };

    slider.addEventListener('input', (e) => applyValue(e.target.value));
    num.addEventListener('input', (e) => applyValue(e.target.value));
}

function initStepperControls() {
    document.querySelectorAll('.step-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            const slider = document.getElementById(`${target}-slider`);
            const num = document.getElementById(`${target}-num`);

            if (!slider || !num) return;

            const min = parseFloat(slider.min);
            const max = parseFloat(slider.max);
            const step = parseFloat(slider.step) || 1;
            const current = parseFloat(slider.value) || 0;

            const direction = btn.classList.contains('step-up') ? 1 : -1;
            let next = current + direction * step;

            next = Math.max(min, Math.min(max, next));
            
            const decimals = step.toString().includes('.') ? step.toString().split('.')[1].length : 0;
            next = parseFloat(next.toFixed(decimals));

            slider.value = next;
            num.value = next;
            slider.dispatchEvent(new Event('input'));
        });
    });
}

function initGravityControl() {
    const select = document.getElementById('plano-g-select');
    const container = document.getElementById('plano-g-custom-container');
    const numInput = document.getElementById('plano-g-num');

    select.addEventListener('change', () => {
        if (select.value === 'custom') {
            container.classList.remove('hidden');
            state.plano.g = parseFloat(numInput.value);
        } else {
            container.classList.add('hidden');
            state.plano.g = parseFloat(select.value);
            numInput.value = select.value;
        }
        updatePlanoInclinado();
    });

    numInput.addEventListener('input', () => {
        state.plano.g = parseFloat(numInput.value) || 9.81;
        updatePlanoInclinado();
    });
}

// =============================================================================
// 3. LÓGICA PLANO INCLINADO
// =============================================================================

function calculatePlanoInclinado() {
    const { p, theta, mu, g } = state.plano;
    const rad = (theta * Math.PI) / 180;

    const m = p / g;
    const p_par = p * Math.sin(rad);
    const p_per = p * Math.cos(rad);
    const n = p_per;
    const fr_max = mu * n;

    let fr, fnet, a, estado;

    // Lógica de Rozamiento según requerimiento
    if (p_par <= fr_max + 1e-7) { // Pequeño margen para precisión numérica
        estado = 'Equilibrio';
        fr = p_par;
        fnet = 0;
        a = 0;
    } else {
        estado = 'Desliza';
        fr = fr_max;
        fnet = p_par - fr;
        a = fnet / m;
    }

    const theta_crit = Math.atan(mu) * (180 / Math.PI);

    state.plano.results = {
        m, p_par, p_per, n, fr_max, fr, fnet, a, estado, theta_crit
    };
}

function updatePlanoResults() {
    const { p_par, p_per, n, fr_max, fr, fnet, a, estado, theta_crit } = state.plano.results;

    document.getElementById('res-plano-n').textContent = n.toFixed(2);
    document.getElementById('res-plano-ppar').textContent = p_par.toFixed(2);
    document.getElementById('res-plano-pper').textContent = p_per.toFixed(2);
    document.getElementById('res-plano-frmax').textContent = fr_max.toFixed(2);
    document.getElementById('res-plano-fr').textContent = fr.toFixed(2);
    document.getElementById('res-plano-fnet').textContent = fnet.toFixed(2);
    document.getElementById('res-plano-a').textContent = a.toFixed(2);
    document.getElementById('res-plano-tcrit').textContent = theta_crit.toFixed(2);

    const badge = document.getElementById('plano-estado-badge');
    badge.textContent = estado;
    badge.className = `badge ${estado === 'Equilibrio' ? 'equilibrium' : 'sliding'}`;
}

function updateEquations() {
    const { p, theta, mu, g } = state.plano;
    const { m, p_par, p_per, n, fr_max, fr, fnet, a, theta_crit, estado } = state.plano.results;

    const container = document.getElementById('plano-equations');
    container.innerHTML = `
        <div><span class="math-formula">m = P / g</span> = ${p} / ${g.toFixed(2)} = <strong>${m.toFixed(2)} kg</strong></div>
        <div><span class="math-formula">P∥ = P · sen(θ)</span> = ${p} · sen(${theta}°) = <strong>${p_par.toFixed(2)} N</strong></div>
        <div><span class="math-formula">P⊥ = P · cos(θ)</span> = ${p} · cos(${theta}°) = <strong>${p_per.toFixed(2)} N</strong></div>
        <div><span class="math-formula">N = P⊥</span> = <strong>${n.toFixed(2)} N</strong></div>
        <div><span class="math-formula">Fr_max = μ · N</span> = ${mu.toFixed(2)} · ${n.toFixed(2)} = <strong>${fr_max.toFixed(2)} N</strong></div>
        ${estado === 'Equilibrio' 
            ? `<div>Como <span class="math-formula">P∥ ≤ Fr_max</span>, el rozamiento real es <span class="math-formula">Fr = P∥</span> = <strong>${fr.toFixed(2)} N</strong></div>`
            : `<div>Como <span class="math-formula">P∥ > Fr_max</span>, el rozamiento es el máximo: <span class="math-formula">Fr = Fr_max</span> = <strong>${fr.toFixed(2)} N</strong></div>`
        }
        <div><span class="math-formula">Fnet = P∥ - Fr</span> = ${p_par.toFixed(2)} - ${fr.toFixed(2)} = <strong>${fnet.toFixed(2)} N</strong></div>
        <div><span class="math-formula">a = Fnet / m</span> = ${fnet.toFixed(2)} / ${m.toFixed(2)} = <strong>${a.toFixed(2)} m/s²</strong></div>
        <div><span class="math-formula">θcrit = arctan(μ)</span> = arctan(${mu.toFixed(2)}) = <strong>${theta_crit.toFixed(2)}°</strong></div>
    `;
}

function updateInterpretation() {
    const { theta, mu } = state.plano;
    const { estado, p_par, fr_max } = state.plano.results;
    const textEl = document.getElementById('plano-interpretation');

    let html = "";

    if (theta === 0) {
        html = "Con θ = 0°, el plano es horizontal. No hay componente paralela del peso y no hay tendencia al deslizamiento.";
    } else if (mu === 0) {
        html = "Como μ = 0, no hay fuerza de rozamiento. Toda la componente paralela del peso produce aceleración hacia abajo del plano.";
    } else if (estado === 'Equilibrio') {
        html = `El cuerpo no desliza porque la componente paralela del peso (<strong>${p_par.toFixed(2)} N</strong>) es menor o igual que la fuerza máxima de rozamiento (<strong>${fr_max.toFixed(2)} N</strong>). El rozamiento actuante se ajusta para igualar a P∥.`;
    } else {
        html = `El cuerpo desliza hacia abajo porque la componente paralela del peso (<strong>${p_par.toFixed(2)} N</strong>) supera la fuerza máxima de rozamiento posible (<strong>${fr_max.toFixed(2)} N</strong>). La aceleración resultante depende de la fuerza neta.`;
    }

    textEl.innerHTML = html;
}

function drawPlanoInclinado() {
    const svg = document.getElementById('plano-svg');
    const { p, theta } = state.plano;
    const { p_par, p_per, n, fr, fnet, estado } = state.plano.results;
    
    const w = 600;
    const h = 400;
    const rad = (theta * Math.PI) / 180;
    
    // Auxiliares vectoriales
    const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
    const scale = (v, k) => ({ x: v.x * k, y: v.y * k });
    
    // 1. Direcciones Base (SVG Global)
    const u = { x: Math.cos(rad), y: -Math.sin(rad) };        // Dirección rampa arriba
    const down = { x: -u.x, y: -u.y };                      // Dirección rampa abajo
    const normal = { x: -Math.sin(rad), y: -Math.cos(rad) }; // Normal saliendo del plano
    const vertical = { x: 0, y: 1 };                         // Vertical hacia abajo
    
    // 2. Geometría Didáctica (Subir conjunto)
    const contact = { x: 290, y: 200 }; 
    const size = 62;
    const center = add(contact, scale(normal, size / 2));
    
    // 3. Escala Lineal Proporcional al Rango del Slider (10 - 1000 N)
    const pMin = 10, pMax = 1000;
    const visualMin = 50, visualMax = 175; // Rango de píxeles útil
    
    // t es la posición normalizada del peso actual en el rango del slider (0 a 1)
    const t = (p - pMin) / (pMax - pMin);
    const pVisualMag = visualMin + t * (visualMax - visualMin);
    
    // Factor de escala universal para mantener proporciones físicas
    const baseScale = pVisualMag / p;
    
    const pLen = pVisualMag;
    const pparLen = p_par * baseScale;
    const pperLen = p_per * baseScale;
    const nLen = n * baseScale;
    const frLen = fr * baseScale;
    const fnetLen = fnet * baseScale;

    // Tips de vectores para dibujo y triángulo
    const tipP = add(center, scale(vertical, pLen));
    const tipPpar = add(center, scale(down, pparLen));
    const tipPper = add(center, scale(normal, -pperLen));
    const tipN = add(center, scale(normal, nLen));
    const tipFr = add(center, scale(u, frLen));

    // Limpieza inicial
    svg.innerHTML = `<defs></defs>`;

    // 1. Suelo y Rampa
    svg.innerHTML += `<line x1="30" y1="${h-40}" x2="${w-30}" y2="${h-40}" stroke="var(--border-color)" stroke-width="1" />`;
    const rLen = 500;
    const rStart = add(contact, scale(u, -rLen * 0.45));
    const rEnd = add(contact, scale(u, rLen * 0.55));
    svg.innerHTML += `<line x1="${rStart.x}" y1="${rStart.y}" x2="${rEnd.x}" y2="${rEnd.y}" stroke="white" stroke-width="7" stroke-linecap="round" />`;

    // 2. Ángulo
    svg.innerHTML += drawAngleArc(rStart.x, rStart.y, theta);

    // 3. Bloque
    const A = add(contact, scale(u, -size/2));
    const B = add(contact, scale(u, size/2));
    const C = add(B, scale(normal, size));
    const D = add(A, scale(normal, size));
    svg.innerHTML += `<polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}" fill="rgba(99, 102, 241, 0.15)" stroke="var(--accent-primary)" stroke-width="2" />`;
    svg.innerHTML += `<circle cx="${center.x}" cy="${center.y}" r="3" fill="var(--accent-primary)" />`;

    // 4. TRIÁNGULO DE DESCOMPOSICIÓN AUXILIAR
    const triStyle = 'stroke="rgba(255,255,255,0.4)" stroke-width="1.5" stroke-dasharray="4,4"';
    svg.innerHTML += `<line x1="${tipPpar.x}" y1="${tipPpar.y}" x2="${tipP.x}" y2="${tipP.y}" ${triStyle} />`;
    svg.innerHTML += `<line x1="${tipPper.x}" y1="${tipPper.y}" x2="${tipP.x}" y2="${tipP.y}" ${triStyle} />`;

    // 5. COMPONENTES DEL PESO (Trazo auxiliar, más finas)
    // P PARALELO (Auxiliar)
    svg.innerHTML += drawVector(center, tipPpar, "rgba(0, 255, 102, 0.7)", "P∥", { 
        strokeWidth: 3.5, labelNormalOffset: 24, fontSize: 16 
    });
    // P PERPENDICULAR (Auxiliar)
    svg.innerHTML += drawVector(center, tipPper, "rgba(167, 139, 250, 0.7)", "P⊥", { 
        strokeWidth: 3.5, labelNormalOffset: 24, fontSize: 16 
    });

    // 6. FUERZAS REALES (Trazo grueso, sólido)
    
    // PESO P (Real)
    svg.innerHTML += drawVector(center, tipP, "#ff1744", "P", { 
        strokeWidth: 6, labelTangentOffset: 28, underlayWidth: 11 
    });

    // NORMAL N (Real)
    svg.innerHTML += drawVector(center, tipN, "#38bdf8", "N", { 
        strokeWidth: 6, labelTangentOffset: 28, underlayWidth: 11 
    });

    // ROZAMIENTO Fr (Real - Centrado didácticamente)
    svg.innerHTML += drawVector(center, tipFr, "#ffea00", "Fr", { 
        strokeWidth: 6, labelNormalOffset: 28, underlayWidth: 11 
    });

    // 7. FUERZA NETA RESULTANTE (Muy auxiliar)
    if (estado === 'Desliza' && fnet > 0.1) {
        const fnetPos = add(center, scale(normal, size * 0.8)); // Arriba del bloque
        svg.innerHTML += drawVector(fnetPos, add(fnetPos, scale(down, fnetLen)), "#fb923c", "Fnet", { 
            strokeWidth: 4, labelNormalOffset: 22, fontSize: 16, dotted: true, underlay: false
        });
    }

    // 8. Nota de escala (Opcional)
    svg.innerHTML += `<text x="30" y="${h-15}" fill="var(--text-muted)" font-size="11" style="font-family: sans-serif; font-style: italic;">Escala visual: los vectores crecen con el peso, manteniendo proporciones relativas.</text>`;
}

function drawVector(start, end, color, label, options = {}) {
    const {
        underlay = true,
        underlayColor = "#020617",
        strokeWidth = 5.5,
        underlayWidth = 10,
        headSize = 13,
        dotted = false,
        labelNormalOffset = 0,
        labelTangentOffset = 0,
        fontSize = 19
    } = options;

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 3) return "";

    const angle = Math.atan2(dy, dx);
    const normalAngle = angle - Math.PI / 2;
    
    // 1. Underlay (Contorno)
    let uLine = "", uHead = "";
    if (underlay) {
        uLine = `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="${underlayColor}" stroke-width="${underlayWidth}" stroke-linecap="round" />`;
        const hS = headSize + 3;
        const uH1x = end.x - hS * Math.cos(angle - Math.PI / 6);
        const uH1y = end.y - hS * Math.sin(angle - Math.PI / 6);
        const uH2x = end.x - hS * Math.cos(angle + Math.PI / 6);
        const uH2y = end.y - hS * Math.sin(angle + Math.PI / 6);
        uHead = `<polygon points="${end.x},${end.y} ${uH1x},${uH1y} ${uH2x},${uH2y}" fill="${underlayColor}" />`;
    }

    // 2. Línea Principal
    const line = `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="${color}" stroke-width="${strokeWidth}" ${dotted ? 'stroke-dasharray="7,3"' : ''} stroke-linecap="round" />`;
    
    // 3. Punta
    const p1x = end.x - headSize * Math.cos(angle - Math.PI / 6);
    const p1y = end.y - headSize * Math.sin(angle - Math.PI / 6);
    const p2x = end.x - headSize * Math.cos(angle + Math.PI / 6);
    const p2y = end.y - headSize * Math.sin(angle + Math.PI / 6);
    const head = `<polygon points="${end.x},${end.y} ${p1x},${p1y} ${p2x},${p2y}" fill="${color}" />`;

    // 4. Etiqueta
    const lx = end.x + labelTangentOffset * Math.cos(angle) + labelNormalOffset * Math.cos(normalAngle);
    const ly = end.y + labelTangentOffset * Math.sin(angle) + labelNormalOffset * Math.sin(normalAngle);

    const text = `<text x="${lx}" y="${ly}" fill="${color}" font-size="${fontSize}" font-weight="900" text-anchor="middle" dominant-baseline="middle" paint-order="stroke" stroke="#020617" stroke-width="4.5" stroke-linejoin="round" style="font-family: 'Inter', sans-serif;">${label}</text>`;
    
    return uLine + uHead + line + head + text;
}

function drawAngleArc(x, y, theta) {
    if (theta < 1) return "";
    const r = 50;
    const rad = (theta * Math.PI) / 180;
    const xEnd = x + r * Math.cos(-rad);
    const yEnd = y + r * Math.sin(-rad);
    const path = `<path d="M ${x+r} ${y} A ${r} ${r} 0 0 0 ${xEnd} ${yEnd}" fill="none" stroke="white" stroke-width="1.5" stroke-dasharray="3,3" />`;
    return path + `<text x="${x + (r + 30) * Math.cos(-rad/2)}" y="${y + (r + 30) * Math.sin(-rad/2)}" fill="white" font-size="15" font-weight="bold" text-anchor="middle" dominant-baseline="middle">${theta}°</text>`;
}

// =============================================================================
// 4. ACCIONES Y EXPORTACIÓN
// =============================================================================

function updatePlanoInclinado() {
    calculatePlanoInclinado();
    updatePlanoResults();
    updateEquations();
    updateInterpretation();
    drawPlanoInclinado();
    addTableRecord();
}

function addTableRecord() {
    const tableBody = document.getElementById('plano-table-body');
    const { p, theta, mu, g } = state.plano;
    const { m, n, p_par, p_per, fr_max, fr, fnet, a, estado } = state.plano.results;

    // Solo agregar si hay cambios significativos para evitar spam (opcional)
    // Aquí agregaremos la fila al principio
    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${p}</td>
        <td>${theta}</td>
        <td>${mu.toFixed(2)}</td>
        <td>${g.toFixed(2)}</td>
        <td>${m.toFixed(2)}</td>
        <td>${n.toFixed(2)}</td>
        <td>${p_par.toFixed(2)}</td>
        <td>${p_per.toFixed(2)}</td>
        <td>${fr_max.toFixed(2)}</td>
        <td>${fr.toFixed(2)}</td>
        <td>${fnet.toFixed(2)}</td>
        <td>${a.toFixed(2)}</td>
        <td><span class="badge ${estado === 'Equilibrio' ? 'equilibrium' : 'sliding'}">${estado}</span></td>
    `;

    // Mantener solo los últimos 20 registros
    if (tableBody.children.length >= 20) {
        tableBody.removeChild(tableBody.lastChild);
    }
    tableBody.insertBefore(row, tableBody.firstChild);
}

function resetPlano() {
    state.plano.p = 100;
    state.plano.theta = 30;
    state.plano.mu = 0.30;
    state.plano.g = 9.81;

    document.getElementById('plano-p-slider').value = 100;
    document.getElementById('plano-p-num').value = 100;
    document.getElementById('plano-theta-slider').value = 30;
    document.getElementById('plano-theta-num').value = 30;
    document.getElementById('plano-mu-slider').value = 0.30;
    document.getElementById('plano-mu-num').value = 0.30;
    document.getElementById('plano-g-select').value = "9.81";
    document.getElementById('plano-g-custom-container').classList.add('hidden');

    updatePlanoInclinado();
}

function exportPlanoCSV() {
    const table = document.getElementById('plano-table');
    let csv = [];
    const rows = table.querySelectorAll('tr');
    
    for (const row of rows) {
        const cols = row.querySelectorAll('th, td');
        const rowData = Array.from(cols).map(col => `"${col.innerText.trim()}"`);
        csv.push(rowData.join(','));
    }
    
    const csvString = csv.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `simulacion_plano_inclinado_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// =============================================================================
// 5. INICIALIZACIÓN
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initStepperControls();
    initGravityControl();

    syncInputs('plano', 'p', state.plano, 'p', updatePlanoInclinado);
    syncInputs('plano', 'theta', state.plano, 'theta', updatePlanoInclinado);
    syncInputs('plano', 'mu', state.plano, 'mu', updatePlanoInclinado);

    initResorteControls();
    initPenduloControls();

    updatePlanoInclinado();
});

// =============================================================================
// 6. LÓGICA RESORTE VERTICAL
// =============================================================================

let resorteAnimationId = null;

function initResorteControls() {
    syncInputs('resorte', 'p', state.resorte, 'p', updateResorteVertical);
    syncInputs('resorte', 'k', state.resorte, 'k', updateResorteVertical);
    syncInputs('resorte', 'a', state.resorte, 'a', updateResorteVertical);
    
    const gSelect = document.getElementById('resorte-g-select');
    const gNum = document.getElementById('resorte-g-num');
    const tSlider = document.getElementById('resorte-t-slider');
    const btnPlay = document.getElementById('resorte-btn-play');
    const btnResetT = document.getElementById('resorte-btn-reset-t');

    gSelect.addEventListener('change', () => {
        if (gSelect.value === 'custom') {
            gNum.style.display = 'block';
            state.resorte.g = parseFloat(gNum.value) || 9.81;
        } else {
            gNum.style.display = 'none';
            state.resorte.g = parseFloat(gSelect.value);
            gNum.value = gSelect.value;
        }
        updateResorteVertical();
    });

    gNum.addEventListener('input', () => {
        state.resorte.g = parseFloat(gNum.value) || 9.81;
        updateResorteVertical();
    });

    tSlider.addEventListener('input', (e) => {
        state.resorte.tEval = parseFloat(e.target.value);
        if (state.resorte.isPlaying) stopResorte();
        updateResorteVertical();
    });

    btnPlay.addEventListener('click', () => {
        if (state.resorte.isPlaying) {
            stopResorte();
        } else {
            playResorte();
        }
    });

    btnResetT.addEventListener('click', resetResorteTime);
}

function calculateResorte() {
    const { p, k, a, g, tEval } = state.resorte;
    const m = p / g;
    const y_eq = p / k; // Posición de equilibrio (estiramiento inicial)
    const omega = Math.sqrt(k / m);
    const T = (2 * Math.PI) / omega;
    const f = 1 / T;
    
    // Movimiento Armónico Simple: y(t) relativo a la posición de equilibrio
    const yt_rel = a * Math.cos(omega * tEval);
    const vt = -a * omega * Math.sin(omega * tEval);
    const yt_total = y_eq + yt_rel; // Estiramiento total desde la longitud natural

    // Energías RELATIVAS AL EQUILIBRIO (Siempre positivas)
    // E = 0.5 * k * A^2
    const ep_elastica = 0.5 * k * Math.pow(yt_rel, 2);
    const ek = 0.5 * m * Math.pow(vt, 2);
    const e_total = 0.5 * k * Math.pow(a, 2);

    state.resorte.results = {
        m, y_eq, yt_rel, yt_total, vt, T, f, e_total, omega, ep_elastica, ek,
        isCompressed: yt_total < 0 // El resorte se comprime respecto a su longitud natural
    };
}

function updateResorteResults() {
    const { m, y_eq, yt_total, vt, T, f, e_total } = state.resorte.results;
    
    document.getElementById('resorte-res-m').textContent = m.toFixed(2);
    document.getElementById('resorte-res-yeq').textContent = y_eq.toFixed(2);
    document.getElementById('resorte-res-yt').textContent = yt_total.toFixed(2);
    document.getElementById('resorte-res-vt').textContent = vt.toFixed(2);
    document.getElementById('resorte-res-t').textContent = T.toFixed(2);
    document.getElementById('resorte-res-f').textContent = f.toFixed(2);
    document.getElementById('resorte-res-et').textContent = e_total.toFixed(2);
    document.getElementById('resorte-res-k').textContent = state.resorte.k.toFixed(0);
    
    const tValEl = document.getElementById('resorte-t-val');
    if (tValEl) tValEl.textContent = state.resorte.tEval.toFixed(2) + " s";
    
    const tSliderEl = document.getElementById('resorte-t-slider');
    if (tSliderEl) tSliderEl.value = state.resorte.tEval;
}

function updateResorteMath() {
    const { p, k, a, g, tEval } = state.resorte;
    const { m, y_eq, omega, T, yt_total, e_total } = state.resorte.results;
    
    const container = document.getElementById('resorte-math');
    container.innerHTML = `
        <div><span class="math-formula">m = P / g</span> = ${p} / ${g} = <strong>${m.toFixed(2)} kg</strong></div>
        <div><span class="math-formula">Δy_eq = P / k</span> = ${p} / ${k} = <strong>${y_eq.toFixed(2)} m</strong></div>
        <div><span class="math-formula">ω = √(k/m)</span> = √(${k}/${m.toFixed(2)}) = <strong>${omega.toFixed(2)} rad/s</strong></div>
        <div><span class="math-formula">T = 2π / ω</span> = 2π / ${omega.toFixed(2)} = <strong>${T.toFixed(2)} s</strong></div>
        <div><span class="math-formula">y(t) = Δy_eq + A·cos(ωt)</span></div>
        <div>y(${tEval.toFixed(2)}) = ${y_eq.toFixed(2)} + ${a}·cos(${omega.toFixed(2)}·${tEval.toFixed(2)}) = <strong>${yt_total.toFixed(2)} m</strong></div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 5px;">* Energías calculadas respecto del equilibrio: E = ½ k A² = <strong>${e_total.toFixed(2)} J</strong></div>
    `;
}

function updateResorteInterpretation() {
    const { p, k, a } = state.resorte;
    const { T, y_eq, isCompressed } = state.resorte.results;
    const container = document.getElementById('resorte-interpretation');
    
    let warning = "";
    if (isCompressed) {
        warning = `<p class="accent" style="color: var(--accent-amber); font-size: 0.85rem; margin-top: 0.5rem;">⚠️ Advertencia: La amplitud (${a}m) supera la elongación de equilibrio (${y_eq.toFixed(2)}m). El resorte se comprime durante parte del ciclo.</p>`;
    }

    container.innerHTML = `
        <p>El sistema oscila alrededor de la posición de equilibrio <strong>y = ${y_eq.toFixed(2)} m</strong>.</p>
        <p>Con un peso de ${p} N y una constante k de ${k} N/m, el período de oscilación es de <strong>${T.toFixed(2)} s</strong>.</p>
        <p>La amplitud de <strong>${a} m</strong> determina el estiramiento máximo (${(y_eq + a).toFixed(2)} m) y mínimo (${(y_eq - a).toFixed(2)} m).</p>
        ${warning}
    `;
}

function drawResorte() {
    const svg = document.getElementById('resorte-svg');
    if (!svg) return;
    const { yt_total, y_eq } = state.resorte.results;
    const { p, k } = state.resorte;
    
    const w = 600;
    const h = 320;
    svg.innerHTML = '';
    
    // Techo
    const startY = 40;
    svg.innerHTML += `<line x1="150" y1="${startY}" x2="450" y2="${startY}" stroke="var(--text-secondary)" stroke-width="4" />`;
    for(let i=150; i<=450; i+=20) {
        svg.innerHTML += `<line x1="${i}" y1="${startY}" x2="${i-10}" y2="${startY-10}" stroke="var(--text-secondary)" stroke-width="1" />`;
    }

    // --- ESCALADO VISUAL DINÁMICO (Depende de k actual) ---
    const pSlider = document.getElementById("resorte-p-slider");
    const aSlider = document.getElementById("resorte-a-slider");

    const pMin = parseFloat(pSlider?.min ?? 10);
    const pMax = parseFloat(pSlider?.max ?? 1000);
    const aMax = parseFloat(aSlider?.max ?? 1.0);

    const yPhysMin = Math.min(0, (pMin / k) - aMax);
    const yPhysMax = (pMax / k) + aMax;
    
    const vMin = 40; 
    const vMax = 260;
    const springMinVisLen = 40; 

    const mapY = (yFis) => {
        const t = (yFis - yPhysMin) / (yPhysMax - yPhysMin);
        const tClamped = Math.max(0, Math.min(1, t));
        return startY + vMin + tClamped * (vMax - vMin);
    };

    const y0Vis = mapY(0); 
    const yEqVis = mapY(y_eq);
    const yTotalVis = mapY(yt_total);
    
    const effectiveYTotalVis = Math.max(yTotalVis, startY + springMinVisLen);
    const springLen = effectiveYTotalVis - startY;

    // Referencia: Longitud Natural (y=0)
    svg.innerHTML += `<line x1="180" y1="${y0Vis}" x2="280" y2="${y0Vis}" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-dasharray="2,2" />`;
    svg.innerHTML += `<text x="120" y="${y0Vis + 4}" fill="rgba(255,255,255,0.3)" font-size="10">Long. Natural</text>`;

    // Referencia: Equilibrio
    svg.innerHTML += `<line x1="320" y1="${yEqVis}" x2="420" y2="${yEqVis}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="4,4" />`;
    svg.innerHTML += `<text x="430" y="${yEqVis + 4}" fill="var(--text-muted)" font-size="10">Equilibrio</text>`;

    // Dibujar Resorte (Zigzag)
    const centerX = 300;
    const numTurns = 12;
    const turnWidth = 25;
    let pathData = `M ${centerX} ${startY}`;
    for(let i=0; i<=numTurns; i++) {
        const ty = startY + (i / numTurns) * springLen;
        const xPos = centerX + (i === 0 || i === numTurns ? 0 : (i % 2 === 1 ? turnWidth : -turnWidth));
        pathData += ` L ${xPos} ${ty}`;
    }
    svg.innerHTML += `<path d="${pathData}" fill="none" stroke="var(--accent-amber)" stroke-width="3" stroke-linejoin="round" />`;

    // Masa (Bloque)
    const blockSize = 46;
    const blockRectY = effectiveYTotalVis;
    const blockCenter = { x: centerX, y: blockRectY + blockSize/2 };
    svg.innerHTML += `<rect x="${centerX - blockSize/2}" y="${blockRectY}" width="${blockSize}" height="${blockSize}" fill="rgba(99, 102, 241, 0.2)" stroke="var(--accent-blue)" stroke-width="2" rx="4" />`;
    
    // DCL
    function getForceLen(f) {
        const maxLen = 60;
        const minLen = 20;
        const t = Math.min(1, Math.abs(f) / 500); 
        return minLen + t * (maxLen - minLen);
    }

    const pLen = getForceLen(p);
    const tipP = { x: blockCenter.x - 35, y: blockCenter.y + pLen };
    svg.innerHTML += drawVector({ x: blockCenter.x - 35, y: blockCenter.y }, tipP, "#ff1744", "P", { strokeWidth: 3.5, labelTangentOffset: 15, fontSize: 11, headSize: 8 });
    
    const f_el = -k * yt_total;
    const f_elLen = getForceLen(f_el);
    let f_elDir = 0;

    if (yt_total > 0) {
        f_elDir = -1; // Resorte estirado: fuerza hacia arriba
    } else if (yt_total < 0) {
        f_elDir = 1;  // Resorte comprimido: fuerza hacia abajo
    }

    if (f_elDir !== 0) {
        const tipFel = { x: blockCenter.x + 35, y: blockCenter.y + (f_elLen * f_elDir) };
        svg.innerHTML += drawVector({ x: blockCenter.x + 35, y: blockCenter.y }, tipFel, "#38bdf8", "Fₑ", { strokeWidth: 3.5, labelTangentOffset: 15, fontSize: 11, headSize: 8 });
    }
}

function drawResorteGraph() {
    const svg = document.getElementById('resorte-graph-svg');
    if (!svg) return;
    const { k, a, tEval, tMax } = state.resorte;
    const { y_eq, omega } = state.resorte.results;
    const w = 600, h = 160, padding = 25;
    svg.innerHTML = '';

    // Mismo rango físico dinámico que la animación
    const pSlider = document.getElementById("resorte-p-slider");
    const aSlider = document.getElementById("resorte-a-slider");
    const pMin = parseFloat(pSlider?.min ?? 10);
    const pMax = parseFloat(pSlider?.max ?? 1000);
    const aMax = parseFloat(aSlider?.max ?? 1.0);

    const yPhysMin = Math.min(0, (pMin / k) - aMax);
    const yPhysMax = (pMax / k) + aMax;
    
    const getX = (t) => padding + (t / tMax) * (w - 2 * padding);
    const getY = (yFis) => {
        const t = (yFis - yPhysMin) / (yPhysMax - yPhysMin);
        const tClamped = Math.max(0, Math.min(1, t));
        return (h - padding) - (tClamped * (h - 2 * padding));
    };

    const axisColor = "rgba(148, 163, 184, 0.15)";
    
    // Eje Natural (y=0)
    const y0Pos = getY(0);
    svg.innerHTML += `<line x1="${padding}" y1="${y0Pos}" x2="${w-padding}" y2="${y0Pos}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />`;
    svg.innerHTML += `<text x="${padding + 5}" y="${y0Pos - 5}" fill="rgba(255,255,255,0.2)" font-size="8">y=0</text>`;

    // Eje Equilibrio
    const yEqPos = getY(y_eq);
    svg.innerHTML += `<line x1="${padding}" y1="${yEqPos}" x2="${w-padding}" y2="${yEqPos}" stroke="${axisColor}" stroke-width="1" stroke-dasharray="2,2" />`; 
    svg.innerHTML += `<text x="${w-padding-40}" y="${yEqPos - 5}" fill="${axisColor}" font-size="8">y_eq</text>`;
    
    // Curva y(t)
    let points = "";
    for (let i = 0; i <= 150; i++) {
        const t = (i / 150) * tMax;
        const yFis = y_eq + a * Math.cos(omega * t);
        points += `${getX(t)},${getY(yFis)} `;
    }
    svg.innerHTML += `<polyline points="${points}" fill="none" stroke="var(--accent-blue)" stroke-width="2" opacity="0.5" />`;
    
    // Marcador
    const curYFis = y_eq + a * Math.cos(omega * tEval);
    const curX = getX(tEval), curY = getY(curYFis);
    svg.innerHTML += `<line x1="${curX}" y1="${padding}" x2="${curX}" y2="${h-padding}" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1" stroke-dasharray="4,2" />`;
    svg.innerHTML += `<circle cx="${curX}" cy="${curY}" r="4" fill="#ffea00" />`;
}

function updateResorteVertical() {
    calculateResorte();
    updateResorteResults();
    updateResorteMath();
    updateResorteInterpretation();
    drawResorte();
    drawResorteGraph();
}

function playResorte() {
    state.resorte.isPlaying = true;
    document.getElementById('resorte-btn-play').textContent = 'Pausar ⏸';
    
    let lastTime = performance.now();
    
    const animate = (now) => {
        if (!state.resorte.isPlaying) return;
        
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        
        state.resorte.tEval += dt;
        if (state.resorte.tEval > state.resorte.tMax) {
            state.resorte.tEval = 0;
        }
        
        updateResorteVertical();
        resorteAnimationId = requestAnimationFrame(animate);
    };
    
    resorteAnimationId = requestAnimationFrame(animate);
}

function stopResorte() {
    state.resorte.isPlaying = false;
    document.getElementById('resorte-btn-play').textContent = 'Reproducir ▶';
    if (resorteAnimationId) cancelAnimationFrame(resorteAnimationId);
}

function resetResorteTime() {
    stopResorte();
    state.resorte.tEval = 0;
    updateResorteVertical();
}

function resetResorte() {
    stopResorte();
    state.resorte.p = 100;
    state.resorte.k = 200;
    state.resorte.a = 0.20;
    state.resorte.g = 9.81;
    state.resorte.tEval = 0;
    
    document.getElementById('resorte-p-slider').value = 100;
    document.getElementById('resorte-p-num').value = 100;
    document.getElementById('resorte-k-slider').value = 200;
    document.getElementById('resorte-k-num').value = 200;
    document.getElementById('resorte-a-slider').value = 0.20;
    document.getElementById('resorte-a-num').value = 0.20;
    document.getElementById('resorte-g-select').value = "9.81";
    document.getElementById('resorte-g-num').style.display = 'none';
    
    updateResorteVertical();
}

function exportResorteCSV() {
    const data = [
        ["Propiedad", "Valor", "Unidad"],
        ["Peso", state.resorte.p, "N"],
        ["Constante k", state.resorte.k, "N/m"],
        ["Amplitud", state.resorte.a, "m"],
        ["Gravedad", state.resorte.g, "m/s²"],
        ["Masa", state.resorte.results.m.toFixed(4), "kg"],
        ["Período", state.resorte.results.T.toFixed(4), "s"],
        ["Frecuencia", state.resorte.results.f.toFixed(4), "Hz"],
        ["Energía Total", state.resorte.results.e_total.toFixed(4), "J"]
    ];
    
    let csvContent = "data:text/csv;charset=utf-8," + data.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "simulacion_resorte_vertical.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// =============================================================================
// 7. LÓGICA PÉNDULO SIMPLE
// =============================================================================

let penduloAnimationId = null;

function initPenduloControls() {
    syncInputs('pendulo', 'p', state.pendulo, 'p', updatePenduloSimple);
    syncInputs('pendulo', 'l', state.pendulo, 'l', updatePenduloSimple);
    syncInputs('pendulo', 'theta0', state.pendulo, 'theta0', updatePenduloSimple);
    
    const gSelect = document.getElementById('pendulo-g-select');
    const gNum = document.getElementById('pendulo-g-num');
    const tSlider = document.getElementById('pendulo-t-slider');
    const btnPlay = document.getElementById('pendulo-btn-play');
    const btnResetT = document.getElementById('pendulo-btn-reset-t');

    gSelect.addEventListener('change', () => {
        if (gSelect.value === 'custom') {
            gNum.style.display = 'block';
            state.pendulo.g = parseFloat(gNum.value) || 9.81;
        } else {
            gNum.style.display = 'none';
            state.pendulo.g = parseFloat(gSelect.value);
            gNum.value = gSelect.value;
        }
        updatePenduloSimple();
    });

    gNum.addEventListener('input', () => {
        state.pendulo.g = parseFloat(gNum.value) || 9.81;
        updatePenduloSimple();
    });

    tSlider.addEventListener('input', (e) => {
        state.pendulo.tEval = parseFloat(e.target.value);
        if (state.pendulo.isPlaying) stopPendulo();
        updatePenduloSimple();
    });

    btnPlay.addEventListener('click', () => {
        if (state.pendulo.isPlaying) {
            stopPendulo();
        } else {
            playPendulo();
        }
    });

    btnResetT.addEventListener('click', resetPenduloTime);
}

function calculatePendulo() {
    const { p, l, theta0, g, tEval } = state.pendulo;
    const m = p / g;
    const theta0_rad = theta0 * Math.PI / 180;
    const omega = Math.sqrt(g / l); 
    const T = 2 * Math.PI * Math.sqrt(l / g);
    const f = 1 / T;
    
    const theta_t_rad = theta0_rad * Math.cos(omega * tEval);
    const omega_inst = -theta0_rad * omega * Math.sin(omega * tEval); 
    const alpha_inst = -Math.pow(omega, 2) * theta_t_rad; 
    
    const vt = l * omega_inst; 
    
    const h = l * (1 - Math.cos(theta_t_rad));
    const u = m * g * h;
    const k_en = 0.5 * m * Math.pow(vt, 2);
    const et = m * g * l * (1 - Math.cos(theta0_rad));

    state.pendulo.results = {
        m, theta0_rad, omega, T, f, theta_t_rad, omega_inst, alpha_inst, vt, h, u, k_en, et
    };
}

function updatePenduloResults() {
    const { m, T, f, omega, et, theta_t_rad, omega_inst, alpha_inst, vt, u, k_en } = state.pendulo.results;
    const { l, theta0, tEval } = state.pendulo;

    document.getElementById('pendulo-res-m').textContent = m.toFixed(2);
    document.getElementById('pendulo-res-theta').textContent = (theta_t_rad * 180 / Math.PI).toFixed(2);
    document.getElementById('pendulo-res-omega-inst').textContent = omega_inst.toFixed(4);
    document.getElementById('pendulo-res-vt').textContent = vt.toFixed(4);
    document.getElementById('pendulo-res-alpha').textContent = alpha_inst.toFixed(4);
    document.getElementById('pendulo-res-t').textContent = T.toFixed(2);
    document.getElementById('pendulo-res-f').textContent = f.toFixed(2);
    document.getElementById('pendulo-res-omega-base').textContent = omega.toFixed(2);
    document.getElementById('pendulo-res-u').textContent = u.toFixed(4);
    document.getElementById('pendulo-res-k').textContent = k_en.toFixed(4);
    document.getElementById('pendulo-res-et').textContent = et.toFixed(4);
    document.getElementById('pendulo-res-l').textContent = l.toFixed(2);
    document.getElementById('pendulo-res-theta0').textContent = theta0.toFixed(1);
    
    const tValEl = document.getElementById('pendulo-t-val');
    if(tValEl) tValEl.textContent = tEval.toFixed(2) + " s";
    
    const tSliderEl = document.getElementById('pendulo-t-slider');
    if(tSliderEl) tSliderEl.value = tEval;
}

function updatePenduloMath() {
    const { p, l, theta0, g, tEval } = state.pendulo;
    const { m, theta0_rad, omega, T, theta_t_rad, omega_inst, vt, et } = state.pendulo.results;
    
    const ptVal = p * Math.sin(theta_t_rad);
    const prVal = p * Math.cos(theta_t_rad);

    const container = document.getElementById('pendulo-math');
    if(!container) return;
    container.innerHTML = `
        <div><span class="math-formula">m = P / g</span> = ${p} / ${g} = <strong>${m.toFixed(2)} kg</strong></div>
        <div><span class="math-formula">θ₀ (rad)</span> = ${theta0}° · π/180 = <strong>${theta0_rad.toFixed(4)} rad</strong></div>
        <div><span class="math-formula">ω = √(g/L)</span> = √(${g}/${l}) = <strong>${omega.toFixed(2)} rad/s</strong></div>
        <div><span class="math-formula">T = 2π√(L/g)</span> = 2π√(${l}/${g}) = <strong>${T.toFixed(2)} s</strong></div>
        <div class="math-formula-alt" style="margin: 0.5rem 0; padding: 0.5rem; background: rgba(255,255,255,0.03); border-radius: 6px;">
            <div style="margin-bottom: 0.3rem;">Descomposición del Peso:</div>
            <div><span class="math-formula">P_t = P · sen(θ)</span> = ${p} · sen(${(theta_t_rad*180/Math.PI).toFixed(1)}°) = <strong>${ptVal.toFixed(2)} N</strong></div>
            <div><span class="math-formula">P_n = P · cos(θ)</span> = ${p} · cos(${(theta_t_rad*180/Math.PI).toFixed(1)}°) = <strong>${prVal.toFixed(2)} N</strong></div>
        </div>
        <div><span class="math-formula">θ(t) = θ₀ cos(ωt)</span> = <strong>${(theta_t_rad*180/Math.PI).toFixed(2)}°</strong></div>
        <div><span class="math-formula">v(t) = L · Ω(t)</span> = <strong>${vt.toFixed(4)} m/s</strong></div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 5px;">* E_total = m·g·L(1-cosθ₀) = <strong>${et.toFixed(4)} J</strong></div>
    `;
}

function updatePenduloInterpretation() {
    const { l, g } = state.pendulo;
    const { T } = state.pendulo.results;
    const container = document.getElementById('pendulo-interpretation');
    if(!container) return;
    
    let text = `<p>El péndulo de <strong>${l} m</strong> tiene un período de <strong>${T.toFixed(2)} s</strong>.</p>`;
    
    if (l > 5) {
        text += `<p>La longitud es grande, lo que produce una oscilación lenta.</p>`;
    } else {
        text += `<p>El período depende de la longitud y la gravedad, no de la masa.</p>`;
    }

    if (g < 4) {
        text += `<p>En gravedad baja (como la Luna o Marte), el péndulo oscila mucho más lento que en la Tierra.</p>`;
    }

    text += `<p>Modelo válido para pequeñas oscilaciones (θ₀ ≤ 15°).</p>`;
    
    container.innerHTML = text;
}

function drawPendulo() {
    const svg = document.getElementById('pendulo-svg');
    if (!svg) return;
    const { l, p, g } = state.pendulo;
    const { theta_t_rad, omega_inst, m } = state.pendulo.results;
    
    svg.innerHTML = '';
    const pivot = { x: 300, y: 45 };

    // --- ESCALA ANGULAR VISUAL EXAGERADA ---
    const thetaReal = theta_t_rad;
    const visualAngleFactor = 3.0;
    const maxVisualAngle = 45 * Math.PI / 180;
    const thetaVisual = Math.max(-maxVisualAngle, Math.min(maxVisualAngle, thetaReal * visualAngleFactor));

    // Mapeo de longitud visual mejorado para encuadre
    const visualLenMin = 120;
    const visualLenMax = 230;
    const lVis = visualLenMin + ((l - 0.2) / (10 - 0.2)) * (visualLenMax - visualLenMin);

    const bobX = pivot.x + lVis * Math.sin(thetaVisual);
    const bobY = pivot.y + lVis * Math.cos(thetaVisual);
    const bob = { x: bobX, y: bobY };

    // Soporte
    svg.innerHTML += `<line x1="250" y1="${pivot.y}" x2="350" y2="${pivot.y}" stroke="var(--text-secondary)" stroke-width="4" />`;
    
    // Vertical de referencia
    svg.innerHTML += `<line x1="${pivot.x}" y1="${pivot.y}" x2="${pivot.x}" y2="${pivot.y + lVis + 20}" stroke="rgba(255,255,255,0.15)" stroke-width="1.2" stroke-dasharray="5,5" />`;

    // Cuerda Visual
    svg.innerHTML += `<line x1="${pivot.x}" y1="${pivot.y}" x2="${bobX}" y2="${bobY}" stroke="var(--text-muted)" stroke-width="2.5" />`;

    // Masa
    svg.innerHTML += `<circle cx="${bobX}" cy="${bobY}" r="16" fill="rgba(99, 102, 241, 0.4)" stroke="var(--accent-blue)" stroke-width="2.5" />`;

    // --- DCL CORRECTO (Diagrama de Cuerpo Libre) ---
    function mapForceToLength(F, Fmax = 1000) {
        const minLen = 22;
        const maxLen = 75;
        const t = Math.min(1, Math.abs(F) / Fmax);
        return minLen + t * (maxLen - minLen);
    }

    const addV = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
    const subV = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
    const mulV = (v, s) => ({ x: v.x * s, y: v.y * s });
    const dotV = (a, b) => a.x * b.x + a.y * b.y;
    const normV = (v) => {
        const len = Math.hypot(v.x, v.y) || 1;
        return { x: v.x / len, y: v.y / len };
    };

    // Eje radial visual: desde pivote hacia la masa.
    const eR = normV({
        x: bob.x - pivot.x,
        y: bob.y - pivot.y
    });

    // Eje hacia el pivote: dirección de la tensión.
    const eTension = mulV(eR, -1);

    // Vector peso visual: SIEMPRE vertical hacia abajo.
    const pLen = mapForceToLength(p);
    const Pvec = { x: 0, y: pLen };
    const tipP = addV(bob, Pvec);

    // Proyección radial del peso.
    const PnVec = mulV(eR, dotV(Pvec, eR));
    const tipPn = addV(bob, PnVec);

    // Componente tangencial.
    const PtVec = subV(Pvec, PnVec);
    const tipPt = addV(bob, PtVec);

    // Tensión: sobre la cuerda, hacia el pivote.
    const vt_fisico = l * omega_inst;
    const tension_fisica = p * Math.cos(thetaReal) + (m * vt_fisico * vt_fisico / l);
    const tLen = mapForceToLength(tension_fisica);
    const tipT = addV(bob, mulV(eTension, tLen));

    // Dibujar fuerzas reales.
    svg.innerHTML += drawVector(bob, tipP, "#ff1744", "P", { strokeWidth: 4, labelTangentOffset: 14, fontSize: 12, underlay: true });
    svg.innerHTML += drawVector(bob, tipT, "#38bdf8", "T", { strokeWidth: 4, labelTangentOffset: 14, fontSize: 12, underlay: true });

    // Dibujar componentes del peso.
    svg.innerHTML += drawVector(bob, tipPn, "rgba(168, 85, 247, 0.9)", "Pn", { strokeWidth: 3, labelTangentOffset: 12, fontSize: 11 });

    if (Math.hypot(PtVec.x, PtVec.y) > 3) {
        svg.innerHTML += drawVector(bob, tipPt, "rgba(74, 222, 128, 0.9)", "Pt", { strokeWidth: 3, labelTangentOffset: 12, fontSize: 11 });

        // Triángulo rectángulo correcto
        svg.innerHTML += `
            <line 
                x1="${tipPn.x}" y1="${tipPn.y}" 
                x2="${tipP.x}" y2="${tipP.y}" 
                stroke="rgba(255,255,255,0.35)" 
                stroke-width="1.3" 
                stroke-dasharray="3,2" 
            />
        `;
        svg.innerHTML += `
            <line 
                x1="${tipPt.x}" y1="${tipPt.y}" 
                x2="${tipP.x}" y2="${tipP.y}" 
                stroke="rgba(255,255,255,0.18)" 
                stroke-width="1.1" 
                stroke-dasharray="3,2" 
            />
        `;

        // Marca de ángulo recto en el vértice tipPn.
        const ePn = normV(PnVec);
        const ePt = normV(PtVec);
        const rSize = 8;
        const c1 = addV(tipPn, mulV(ePn, -rSize));
        const c2 = addV(c1, mulV(ePt, rSize));
        const c3 = addV(tipPn, mulV(ePt, rSize));

        svg.innerHTML += `
            <polyline 
                points="${c1.x},${c1.y} ${c2.x},${c2.y} ${c3.x},${c3.y}" 
                fill="none" 
                stroke="rgba(255,255,255,0.45)" 
                stroke-width="1.2" 
            />
        `;
    }

    // Nota Didáctica
    svg.innerHTML += `<text x="10" y="310" fill="var(--text-muted)" font-size="10" font-style="italic" opacity="0.7">Escala angular visual exagerada para claridad didáctica.</text>`;
}

function drawPenduloGraph() {
    const svg = document.getElementById('pendulo-graph-svg');
    if (!svg) return;
    const { theta0, tEval, tMax, l, g } = state.pendulo;
    const omega = Math.sqrt(g / l);
    const w = 600, h = 160, padding = 25;
    svg.innerHTML = '';

    const getX = (t) => padding + (t / tMax) * (w - 2 * padding);
    const getY = (thetaDeg) => (h / 2) - (thetaDeg / 20) * (h / 2 - padding);

    const axisColor = "rgba(148, 163, 184, 0.15)";
    svg.innerHTML += `<line x1="${padding}" y1="${h/2}" x2="${w-padding}" y2="${h/2}" stroke="${axisColor}" stroke-width="1" />`; 
    
    // Curva theta(t)
    let points = "";
    for (let i = 0; i <= 150; i++) {
        const t = (i / 150) * tMax;
        const th = theta0 * Math.cos(omega * t);
        points += `${getX(t)},${getY(th)} `;
    }
    svg.innerHTML += `<polyline points="${points}" fill="none" stroke="var(--accent-blue)" stroke-width="2" opacity="0.5" />`;
    
    // Marcador t actual
    const curTheta = theta0 * Math.cos(omega * tEval);
    const curX = getX(tEval), curY = getY(curTheta);
    svg.innerHTML += `<line x1="${curX}" y1="${padding}" x2="${curX}" y2="${h-padding}" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1" stroke-dasharray="4,2" />`;
    svg.innerHTML += `<circle cx="${curX}" cy="${curY}" r="4" fill="#ffea00" />`;
}

function updatePenduloSimple() {
    calculatePendulo();
    updatePenduloResults();
    updatePenduloMath();
    updatePenduloInterpretation();
    drawPendulo();
    drawPenduloGraph();
}

function playPendulo() {
    if (state.pendulo.isPlaying) return;
    state.pendulo.isPlaying = true;
    const btnPlay = document.getElementById('pendulo-btn-play');
    if(btnPlay) btnPlay.textContent = "Pausar ⏸";
    
    let lastTime = performance.now();
    const animate = (now) => {
        if (!state.pendulo.isPlaying) return;
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        
        state.pendulo.tEval += dt;
        if (state.pendulo.tEval >= state.pendulo.tMax) {
            state.pendulo.tEval = 0;
        }
        
        updatePenduloSimple();
        penduloAnimationId = requestAnimationFrame(animate);
    };
    penduloAnimationId = requestAnimationFrame(animate);
}

function stopPendulo() {
    state.pendulo.isPlaying = false;
    const btnPlay = document.getElementById('pendulo-btn-play');
    if(btnPlay) btnPlay.textContent = "Reproducir ▶";
    if (penduloAnimationId) cancelAnimationFrame(penduloAnimationId);
}

function resetPenduloTime() {
    stopPendulo();
    state.pendulo.tEval = 0;
    updatePenduloSimple();
}

function resetPendulo() {
    stopPendulo();
    state.pendulo.p = 100;
    state.pendulo.l = 2.0;
    state.pendulo.theta0 = 10;
    state.pendulo.g = 9.81;
    state.pendulo.tEval = 0;
    
    const gSelect = document.getElementById('pendulo-g-select');
    if(gSelect) gSelect.value = "9.81";
    
    const gNum = document.getElementById('pendulo-g-num');
    if(gNum) {
        gNum.style.display = 'none';
        gNum.value = "9.81";
    }
    
    updatePenduloSimple();
    
    ['p', 'l', 'theta0'].forEach(key => {
        const slider = document.getElementById(`pendulo-${key}-slider`);
        const num = document.getElementById(`pendulo-${key}-num`);
        if(slider) slider.value = state.pendulo[key];
        if(num) num.value = state.pendulo[key];
    });
}

function exportPenduloCSV() {
    const { p, l, theta0, g } = state.pendulo;
    const { m, T, f, omega, et } = state.pendulo.results;
    
    const data = [
        ["Propiedad", "Valor", "Unidad"],
        ["Peso", p, "N"],
        ["Longitud", l, "m"],
        ["Angulo Inicial", theta0, "deg"],
        ["Gravedad", g, "m/s2"],
        ["Masa", m.toFixed(4), "kg"],
        ["Periodo", T.toFixed(4), "s"],
        ["Frecuencia", f.toFixed(4), "Hz"],
        ["Frecuencia Angular", omega.toFixed(4), "rad/s"],
        ["Energia Total", et.toFixed(6), "J"]
    ];
    
    let csvContent = "data:text/csv;charset=utf-8," + data.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "simulacion_pendulo_simple.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
