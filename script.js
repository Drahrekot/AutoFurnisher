/**
 * FloorCraft — Smart Furniture Layout Planner
 * Features: Door placement, AI-powered image detection (multi-provider),
 * door-aware layout optimization, drag/resize/rotate furniture
 */
const App = (() => {
    'use strict';

    // ===== STATE =====
    let state = {
        roomWidth: 20,
        roomHeight: 16,
        scale: 40,
        furniture: [],
        doors: [],
        selectedId: null,
        dragging: null,
        resizing: null,
        idCounter: 0,
        doorIdCounter: 0,
        floorPlanImage: null,
        showOverlay: false,
        overlayOpacity: 0.35
    };

    // ===== FURNITURE CATALOG =====
    const CATALOG = {
        sofa:       { name: 'Sofa',         w: 6, h: 3,   color: '#6366f1' },
        bed:        { name: 'Bed',          w: 6, h: 5,   color: '#8b5cf6' },
        desk:       { name: 'Desk',         w: 4, h: 2,   color: '#0891b2' },
        table:      { name: 'Dining Table', w: 4, h: 3,   color: '#d97706' },
        chair:      { name: 'Chair',        w: 2, h: 2,   color: '#059669' },
        bookshelf:  { name: 'Bookshelf',    w: 4, h: 1,   color: '#dc2626' },
        wardrobe:   { name: 'Wardrobe',     w: 5, h: 2,   color: '#7c3aed' },
        tv:         { name: 'TV Stand',     w: 5, h: 1.5, color: '#475569' },
        coffee:     { name: 'Coffee Table', w: 3, h: 2,   color: '#b45309' },
        nightstand: { name: 'Nightstand',   w: 1.5, h: 1.5, color: '#64748b' }
    };

    const DOOR_CLEARANCE = 3.5;
    let canvas, ctx;

    // ===== INITIALIZATION =====
    function init() {
        canvas = document.getElementById('roomCanvas');
        ctx = canvas.getContext('2d');
        resizeCanvas();
        bindEvents();
        render();
    }

    function resizeCanvas() {
        const container = canvas.parentElement;
        const maxW = container.clientWidth - 48;
        const maxH = container.clientHeight - 48;
        const scaleX = maxW / state.roomWidth;
        const scaleY = maxH / state.roomHeight;
        state.scale = Math.min(scaleX, scaleY, 50);
        canvas.width = state.roomWidth * state.scale;
        canvas.height = state.roomHeight * state.scale;
    }

    // ===== RENDERING =====
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawGrid();
        drawFloorPlanOverlay();
        drawDoors();
        drawDoorClearanceZones();
        drawFurniture();
        drawResizeHandles();
    }

    function drawGrid() {
        const s = state.scale;
        const w = canvas.width;
        const h = canvas.height;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 1;
        for (let x = 0; x <= state.roomWidth; x++) {
            ctx.beginPath(); ctx.moveTo(x * s, 0); ctx.lineTo(x * s, h); ctx.stroke();
        }
        for (let y = 0; y <= state.roomHeight; y++) {
            ctx.beginPath(); ctx.moveTo(0, y * s); ctx.lineTo(w, y * s); ctx.stroke();
        }
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.roomWidth + ' ft', w / 2, h - 6);
        ctx.save();
        ctx.translate(12, h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(state.roomHeight + ' ft', 0, 0);
        ctx.restore();
    }

    function drawFloorPlanOverlay() {
        if (!state.showOverlay || !state.floorPlanImage) return;
        ctx.save();
        ctx.globalAlpha = state.overlayOpacity;
        ctx.drawImage(state.floorPlanImage, 0, 0, canvas.width, canvas.height);
        ctx.restore();
    }

    function drawDoors() {
        const s = state.scale;
        state.doors.forEach(door => {
            const pos = getDoorPixelPosition(door);
            ctx.save();
            ctx.fillStyle = '#fef2f2';
            ctx.fillRect(pos.x, pos.y, pos.w, pos.h);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            const arc = getDoorArcCenter(door, pos);
            const radius = door.width * s * 0.9;
            const angles = getDoorArcAngles(door);
            ctx.beginPath();
            ctx.arc(arc.x, arc.y, radius, angles.start, angles.end);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.lineTo(pos.x + pos.w, pos.y + pos.h);
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('DOOR', pos.x + pos.w / 2, pos.y + pos.h / 2);
            ctx.restore();
        });
    }

    function drawDoorClearanceZones() {
        if (state.doors.length === 0) return;
        const s = state.scale;
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = '#ef4444';
        state.doors.forEach(door => {
            const zone = getDoorClearanceZone(door);
            ctx.fillRect(zone.x * s, zone.y * s, zone.w * s, zone.h * s);
        });
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        state.doors.forEach(door => {
            const zone = getDoorClearanceZone(door);
            ctx.strokeRect(zone.x * s, zone.y * s, zone.w * s, zone.h * s);
        });
        ctx.setLineDash([]);
        ctx.restore();
    }

    function getDoorPixelPosition(door) {
        const s = state.scale;
        const wallLen = (door.wall === 'top' || door.wall === 'bottom') ? state.roomWidth : state.roomHeight;
        const offset = (door.position / 100) * wallLen - door.width / 2;
        switch (door.wall) {
            case 'top':    return { x: offset * s, y: 0, w: door.width * s, h: 4 };
            case 'bottom': return { x: offset * s, y: canvas.height - 4, w: door.width * s, h: 4 };
            case 'left':   return { x: 0, y: offset * s, w: 4, h: door.width * s };
            case 'right':  return { x: canvas.width - 4, y: offset * s, w: 4, h: door.width * s };
        }
    }

    function getDoorArcCenter(door, pos) {
        switch (door.wall) {
            case 'top':    return { x: pos.x, y: pos.y + pos.h };
            case 'bottom': return { x: pos.x, y: pos.y };
            case 'left':   return { x: pos.x + pos.w, y: pos.y };
            case 'right':  return { x: pos.x, y: pos.y };
        }
    }

    function getDoorArcAngles(door) {
        switch (door.wall) {
            case 'top':    return { start: 0, end: Math.PI / 2 };
            case 'bottom': return { start: -Math.PI / 2, end: 0 };
            case 'left':   return { start: 0, end: Math.PI / 2 };
            case 'right':  return { start: Math.PI / 2, end: Math.PI };
        }
    }

    function getDoorClearanceZone(door) {
        const wallLen = (door.wall === 'top' || door.wall === 'bottom') ? state.roomWidth : state.roomHeight;
        const offset = (door.position / 100) * wallLen - door.width / 2;
        const cl = DOOR_CLEARANCE;
        switch (door.wall) {
            case 'top':    return { x: Math.max(0, offset - 0.5), y: 0, w: door.width + 1, h: cl };
            case 'bottom': return { x: Math.max(0, offset - 0.5), y: state.roomHeight - cl, w: door.width + 1, h: cl };
            case 'left':   return { x: 0, y: Math.max(0, offset - 0.5), w: cl, h: door.width + 1 };
            case 'right':  return { x: state.roomWidth - cl, y: Math.max(0, offset - 0.5), w: cl, h: door.width + 1 };
        }
    }

    function drawFurniture() {
        const s = state.scale;
        state.furniture.forEach(item => {
            const x = item.x * s, y = item.y * s, w = item.w * s, h = item.h * s;
            ctx.shadowColor = 'rgba(0,0,0,0.1)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
            ctx.fillStyle = item.color + (state.selectedId === item.id ? 'dd' : '99');
            ctx.fillRect(x, y, w, h);
            ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
            ctx.strokeStyle = item.color;
            ctx.lineWidth = state.selectedId === item.id ? 2.5 : 1.5;
            ctx.strokeRect(x, y, w, h);
            if (state.selectedId === item.id) {
                ctx.setLineDash([4, 4]); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1;
                ctx.strokeRect(x - 3, y - 3, w + 6, h + 6); ctx.setLineDash([]);
            }
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold ' + Math.max(10, Math.min(13, s * 0.35)) + 'px Inter, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(item.name, x + w / 2, y + h / 2 - 7);
            ctx.font = Math.max(9, Math.min(11, s * 0.28)) + 'px Inter, sans-serif';
            ctx.fillStyle = '#64748b';
            ctx.fillText(item.w + '\u00d7' + item.h, x + w / 2, y + h / 2 + 8);
        });
    }

    function drawResizeHandles() {
        if (!state.selectedId) return;
        const item = state.furniture.find(f => f.id === state.selectedId);
        if (!item) return;
        const s = state.scale;
        ctx.fillStyle = '#4f46e5'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(item.x * s + item.w * s, item.y * s + item.h * s, 5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
    }

    // ===== EVENT HANDLING =====
    function bindEvents() {
        canvas.addEventListener('mousedown', onMouseDown);
        canvas.addEventListener('mousemove', onMouseMove);
        canvas.addEventListener('mouseup', onMouseUp);
        canvas.addEventListener('dblclick', onDoubleClick);
        window.addEventListener('resize', () => { resizeCanvas(); render(); });
        document.addEventListener('keydown', onKeyDown);
    }

    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return { x: (e.clientX - rect.left) / state.scale, y: (e.clientY - rect.top) / state.scale };
    }

    function onMouseDown(e) {
        const pos = getMousePos(e);
        if (state.selectedId) {
            const item = state.furniture.find(f => f.id === state.selectedId);
            if (item) {
                if (Math.abs(pos.x - item.x - item.w) < 0.4 && Math.abs(pos.y - item.y - item.h) < 0.4) {
                    state.resizing = { id: item.id, startX: pos.x, startY: pos.y, origW: item.w, origH: item.h };
                    canvas.style.cursor = 'nwse-resize'; return;
                }
            }
        }
        let clicked = null;
        for (let i = state.furniture.length - 1; i >= 0; i--) {
            const it = state.furniture[i];
            if (pos.x >= it.x && pos.x <= it.x + it.w && pos.y >= it.y && pos.y <= it.y + it.h) { clicked = it; break; }
        }
        if (clicked) {
            state.selectedId = clicked.id;
            state.dragging = { id: clicked.id, offsetX: pos.x - clicked.x, offsetY: pos.y - clicked.y };
            canvas.style.cursor = 'grabbing';
        } else { state.selectedId = null; }
        render();
    }

    function onMouseMove(e) {
        const pos = getMousePos(e);
        if (state.resizing) {
            const item = state.furniture.find(f => f.id === state.resizing.id);
            if (item) {
                item.w = Math.max(1, Math.round((state.resizing.origW + pos.x - state.resizing.startX) * 2) / 2);
                item.h = Math.max(1, Math.round((state.resizing.origH + pos.y - state.resizing.startY) * 2) / 2);
                if (item.x + item.w > state.roomWidth) item.w = state.roomWidth - item.x;
                if (item.y + item.h > state.roomHeight) item.h = state.roomHeight - item.y;
                render(); updateFurnitureList();
            }
            return;
        }
        if (state.dragging) {
            const item = state.furniture.find(f => f.id === state.dragging.id);
            if (item) {
                let nx = Math.round((pos.x - state.dragging.offsetX) * 2) / 2;
                let ny = Math.round((pos.y - state.dragging.offsetY) * 2) / 2;
                item.x = Math.max(0, Math.min(state.roomWidth - item.w, nx));
                item.y = Math.max(0, Math.min(state.roomHeight - item.h, ny));
                render();
            }
            return;
        }
        if (state.selectedId) {
            const item = state.furniture.find(f => f.id === state.selectedId);
            if (item && Math.abs(pos.x - item.x - item.w) < 0.4 && Math.abs(pos.y - item.y - item.h) < 0.4) {
                canvas.style.cursor = 'nwse-resize'; return;
            }
        }
        let hovered = false;
        for (let i = state.furniture.length - 1; i >= 0; i--) {
            const it = state.furniture[i];
            if (pos.x >= it.x && pos.x <= it.x + it.w && pos.y >= it.y && pos.y <= it.y + it.h) { hovered = true; break; }
        }
        canvas.style.cursor = hovered ? 'grab' : 'crosshair';
    }

    function onMouseUp() { state.dragging = null; state.resizing = null; canvas.style.cursor = 'crosshair'; }

    function onDoubleClick() {
        if (!state.selectedId) return;
        const item = state.furniture.find(f => f.id === state.selectedId);
        if (item) {
            const tmp = item.w; item.w = item.h; item.h = tmp;
            if (item.x + item.w > state.roomWidth) item.x = state.roomWidth - item.w;
            if (item.y + item.h > state.roomHeight) item.y = state.roomHeight - item.h;
            render(); updateFurnitureList(); setStatus('Rotated ' + item.name);
        }
    }

    function onKeyDown(e) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId && document.activeElement.tagName !== 'INPUT') {
            state.furniture = state.furniture.filter(f => f.id !== state.selectedId);
            state.selectedId = null; render(); updateFurnitureList(); setStatus('Furniture removed');
        }
    }

    // ===== DOOR MANAGEMENT =====
    function addDoor() {
        const wall = document.getElementById('doorWall').value;
        const position = parseInt(document.getElementById('doorPosition').value) || 50;
        const width = parseFloat(document.getElementById('doorWidth').value) || 3;
        state.doors.push({ id: ++state.doorIdCounter, wall, position: Math.max(10, Math.min(90, position)), width });
        updateDoorList(); render();
        setStatus('Door added on ' + wall + ' wall at ' + position + '%');
    }

    function removeDoor(id) { state.doors = state.doors.filter(d => d.id !== id); updateDoorList(); render(); }

    function updateDoorList() {
        const list = document.getElementById('doorList');
        document.getElementById('doorCountLabel').textContent = state.doors.length;
        if (state.doors.length === 0) { list.innerHTML = '<p class="text-xs text-gray-400 italic">No doors placed</p>'; return; }
        list.innerHTML = state.doors.map(d =>
            '<div class="flex items-center justify-between p-1.5 bg-red-50 rounded group">' +
            '<div class="flex items-center gap-2"><span class="text-xs text-red-600 font-medium">' + d.wall + '</span>' +
            '<span class="text-xs text-gray-400">' + d.width + 'ft @ ' + d.position + '%</span></div>' +
            '<button onclick="App.removeDoor(' + d.id + ')" class="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">' +
            '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div>'
        ).join('');
    }

    // ===== FURNITURE MANAGEMENT =====
    function addFurniture(type) {
        type = type || document.getElementById('furnitureType').value;
        const cat = CATALOG[type];
        if (!cat) return;
        state.furniture.push({
            id: ++state.idCounter, type, name: cat.name, w: cat.w, h: cat.h,
            x: Math.random() * (state.roomWidth - cat.w),
            y: Math.random() * (state.roomHeight - cat.h),
            color: cat.color
        });
        updateFurnitureList(); render(); setStatus('Added ' + cat.name);
    }

    function removeFurniture(id) {
        state.furniture = state.furniture.filter(f => f.id !== id);
        if (state.selectedId === id) state.selectedId = null;
        updateFurnitureList(); render();
    }

    function updateFurnitureList() {
        const list = document.getElementById('furnitureList');
        document.getElementById('furnitureCount').textContent = '(' + state.furniture.length + ')';
        if (state.furniture.length === 0) { list.innerHTML = '<p class="text-xs text-gray-400 italic">No furniture added yet</p>'; return; }
        list.innerHTML = state.furniture.map(item =>
            '<div class="flex items-center justify-between p-2 bg-gray-50 rounded-lg group">' +
            '<div class="flex items-center gap-2"><div class="w-3 h-3 rounded" style="background:' + item.color + '"></div>' +
            '<span class="text-xs text-gray-700">' + item.name + '</span>' +
            '<span class="text-xs text-gray-400">' + item.w + '\u00d7' + item.h + '</span></div>' +
            '<button onclick="App.removeFurniture(' + item.id + ')" class="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div>'
        ).join('');
    }

    // ===== LAYOUT OPTIMIZATION ENGINE (DOOR-AWARE) =====
    function generateLayout() {
        if (state.furniture.length === 0) { setStatus('Add furniture first'); return; }
        setStatus('Generating door-aware optimized layout...');
        const sorted = [...state.furniture].sort((a, b) => (b.w * b.h) - (a.w * a.h));
        const placed = [];
        const PADDING = 0.5;
        const PATH_WIDTH = 2.5;
        const doorZones = state.doors.map(d => getDoorClearanceZone(d));

        sorted.forEach((item, index) => {
            let bestPos = null, bestScore = -Infinity;
            const candidates = genCandidates(item, PATH_WIDTH);
            candidates.forEach(pos => {
                if (!isValid(pos.x, pos.y, item.w, item.h, placed, PADDING, doorZones)) return;
                const score = scorePos(pos.x, pos.y, item.w, item.h, index, sorted.length, doorZones);
                if (score > bestScore) { bestScore = score; bestPos = pos; }
            });
            if (bestPos) { item.x = bestPos.x; item.y = bestPos.y; }
            else {
                const fb = fallbackPos(item, placed, PADDING, doorZones);
                if (fb) { item.x = fb.x; item.y = fb.y; }
            }
            placed.push(item);
        });
        render(); updateFurnitureList();
        setStatus('Layout optimized! Doors kept clear. Drag to fine-tune, double-click to rotate.');
    }

    function genCandidates(item, pw) {
        const pos = [], step = 0.5, m = 0.25;
        for (let x = m; x <= state.roomWidth - item.w - m; x += step) {
            pos.push({ x, y: m }); pos.push({ x, y: state.roomHeight - item.h - m });
        }
        for (let y = m; y <= state.roomHeight - item.h - m; y += step) {
            pos.push({ x: m, y }); pos.push({ x: state.roomWidth - item.w - m, y });
        }
        if (item.w * item.h < 8) {
            for (let x = pw; x <= state.roomWidth - item.w - pw; x += step)
                for (let y = pw; y <= state.roomHeight - item.h - pw; y += step)
                    pos.push({ x, y });
        }
        return pos;
    }

    function isValid(x, y, w, h, placed, pad, doorZones) {
        if (x < 0 || y < 0 || x + w > state.roomWidth || y + h > state.roomHeight) return false;
        for (const o of placed) {
            if (x < o.x + o.w + pad && x + w > o.x - pad && y < o.y + o.h + pad && y + h > o.y - pad) return false;
        }
        for (const z of doorZones) {
            if (x < z.x + z.w && x + w > z.x && y < z.y + z.h && y + h > z.y) return false;
        }
        return true;
    }

    function scorePos(x, y, w, h, idx, total, doorZones) {
        let score = 0;
        const rw = state.roomWidth, rh = state.roomHeight;
        const dw = Math.min(x, y, rw - x - w, rh - y - h);
        if (idx < total * 0.6) score += (2 - dw) * 10;
        if (w * h > 12) {
            const cd = Math.min(Math.hypot(x, y), Math.hypot(x, rh-y-h), Math.hypot(rw-x-w, y), Math.hypot(rw-x-w, rh-y-h));
            score += (5 - cd) * 3;
        }
        score += Math.hypot(x + w/2 - rw/2, y + h/2 - rh/2) * 2;
        for (const z of doorZones) {
            const dx = Math.max(0, z.x - (x+w), x - (z.x+z.w));
            const dy = Math.max(0, z.y - (y+h), y - (z.y+z.h));
            const d = Math.hypot(dx, dy);
            if (d < 2) score -= (2 - d) * 15;
        }
        return score;
    }

    function fallbackPos(item, placed, pad, doorZones) {
        for (let y = 0.5; y <= state.roomHeight - item.h; y += 0.5)
            for (let x = 0.5; x <= state.roomWidth - item.w; x += 0.5)
                if (isValid(x, y, item.w, item.h, placed, pad, doorZones)) return { x, y };
        return { x: 1, y: 1 };
    }

    // ===== AI-POWERED IMAGE DETECTION (MULTI-PROVIDER) =====
    function handleFloorPlan(event) {
        const file = event.target.files[0];
        if (!file) return;
        const statusEl = document.getElementById('uploadStatus');
        statusEl.classList.remove('hidden');
        statusEl.textContent = 'Processing image...';

        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                state.floorPlanImage = img;
                document.getElementById('showOverlayLabel').classList.remove('hidden');
                const provider = document.getElementById('aiProvider').value;
                const apiKey = (document.getElementById('apiKey') || {}).value || '';
                if (provider !== 'none' && apiKey.trim()) {
                    detectWithAI(e.target.result, provider, apiKey.trim(), statusEl);
                } else {
                    detectWithLocalEngine(img, statusEl);
                }
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    async function detectWithAI(imageDataUrl, provider, apiKey, statusEl) {
        statusEl.innerHTML = '<span class="spinner"></span> Analyzing with AI (' + provider + ')...';
        const base64Data = imageDataUrl.split(',')[1];
        const mimeType = imageDataUrl.split(';')[0].split(':')[1];

        const prompt = 'You are an expert floor plan analyst. Identify all furniture in this image. ' +
            'Classify each as one of: sofa, bed, desk, table, chair, bookshelf, wardrobe, tv, coffee, nightstand. ' +
            'Respond ONLY with JSON: {"furniture":["sofa","bed","chair"],"confidence":0.85,"notes":"description"}';

        try {
            let text = '';
            if (provider === 'gemini') {
                const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + apiKey, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64Data } }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: 'application/json' } })
                });
                if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || 'Gemini error ' + res.status); }
                const d = await res.json();
                // Gemini 2.5 may have multiple parts (thinking + response) — extract all text
                const parts = d.candidates?.[0]?.content?.parts || [];
                text = parts.map(p => p.text || '').join('\n');
            } else if (provider === 'openai') {
                const res = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                    body: JSON.stringify({ model: 'gpt-4o', messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: imageDataUrl, detail: 'low' } }] }], max_tokens: 512, temperature: 0.2 })
                });
                if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || 'OpenAI error ' + res.status); }
                const d = await res.json();
                text = d.choices?.[0]?.message?.content || '';
            } else if (provider === 'openrouter') {
                const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                    body: JSON.stringify({ model: 'google/gemini-2.5-flash-preview-05-20', messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: imageDataUrl } }] }], max_tokens: 512, temperature: 0.2 })
                });
                if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || 'OpenRouter error ' + res.status); }
                const d = await res.json();
                text = d.choices?.[0]?.message?.content || '';
            }

            const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
            if (!jsonMatch) throw new Error('No valid JSON in response. Raw: ' + text.substring(0, 100));
            const jsonStr = jsonMatch[1] || jsonMatch[0];
            const result = JSON.parse(jsonStr);

            // Only add furniture (never auto-add doors from image scan)
            state.furniture = [];
            state.idCounter = 0;
            if (result.furniture && Array.isArray(result.furniture)) {
                result.furniture.forEach(type => { if (CATALOG[type]) addFurniture(type); });
            }
            setTimeout(() => generateLayout(), 200);
            const conf = result.confidence ? ' (' + Math.round(result.confidence * 100) + '% confidence)' : '';
            statusEl.textContent = 'AI detected ' + (result.furniture?.length || 0) + ' items' + conf;
            statusEl.classList.add('text-green-600');
            if (result.notes) statusEl.title = result.notes;
            setTimeout(() => statusEl.classList.remove('text-green-600'), 5000);

        } catch (err) {
            console.error('AI error:', err);
            statusEl.textContent = 'AI failed: ' + err.message.substring(0, 60) + '... Using local detection.';
            statusEl.classList.add('text-amber-600');
            setTimeout(() => { statusEl.classList.remove('text-amber-600'); detectWithLocalEngine(state.floorPlanImage, statusEl); }, 2000);
        }
    }

    /** Local detection engine — furniture only, no auto-door placement */
    function detectWithLocalEngine(img, statusEl) {
        statusEl.innerHTML = '<span class="spinner"></span> Running local analysis...';
        setTimeout(() => {
            const W = Math.min(img.width, 500);
            const H = Math.round((img.height / img.width) * W);
            const tc = document.createElement('canvas');
            const tx = tc.getContext('2d');
            tc.width = W; tc.height = H;
            tx.drawImage(img, 0, 0, W, H);
            const imageData = tx.getImageData(0, 0, W, H);
            const px = imageData.data;

            // Grayscale
            const gray = new Float32Array(W * H);
            for (let i = 0; i < W * H; i++) { const idx = i * 4; gray[i] = 0.299*px[idx] + 0.587*px[idx+1] + 0.114*px[idx+2]; }

            // Gaussian blur 3x3
            const blur = new Float32Array(W * H);
            const k = [1,2,1,2,4,2,1,2,1];
            for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++) {
                let s = 0, ki = 0;
                for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) s += gray[(y+ky)*W+(x+kx)] * k[ki++];
                blur[y*W+x] = s / 16;
            }

            // Sobel edges
            const edges = new Float32Array(W * H);
            let maxE = 0;
            for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++) {
                const gx = -blur[(y-1)*W+(x-1)] + blur[(y-1)*W+(x+1)] - 2*blur[y*W+(x-1)] + 2*blur[y*W+(x+1)] - blur[(y+1)*W+(x-1)] + blur[(y+1)*W+(x+1)];
                const gy = -blur[(y-1)*W+(x-1)] - 2*blur[(y-1)*W+x] - blur[(y-1)*W+(x+1)] + blur[(y+1)*W+(x-1)] + 2*blur[(y+1)*W+x] + blur[(y+1)*W+(x+1)];
                const m = Math.sqrt(gx*gx + gy*gy); edges[y*W+x] = m; if (m > maxE) maxE = m;
            }

            // Threshold + dilate
            const thr = maxE * 0.12;
            const bin = new Uint8Array(W * H);
            for (let i = 0; i < W*H; i++) bin[i] = edges[i] > thr ? 1 : 0;
            const dil = new Uint8Array(W * H);
            for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++) {
                if (bin[y*W+x] || bin[(y-1)*W+x] || bin[(y+1)*W+x] || bin[y*W+(x-1)] || bin[y*W+(x+1)]) dil[y*W+x] = 1;
            }

            // Connected components
            const labels = new Int32Array(W * H);
            let lc = 0;
            const regions = [];
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                if (dil[y*W+x] === 0 && labels[y*W+x] === 0) {
                    lc++;
                    const r = { minX: x, minY: y, maxX: x, maxY: y, pixels: 0, totalBright: 0, totalR: 0, totalG: 0, totalB: 0 };
                    const stack = [[x, y]]; labels[y*W+x] = lc;
                    while (stack.length > 0) {
                        const [cx, cy] = stack.pop(); r.pixels++;
                        r.totalBright += gray[cy*W+cx];
                        const pi = (cy*W+cx)*4; r.totalR += px[pi]; r.totalG += px[pi+1]; r.totalB += px[pi+2];
                        if (cx < r.minX) r.minX = cx; if (cx > r.maxX) r.maxX = cx;
                        if (cy < r.minY) r.minY = cy; if (cy > r.maxY) r.maxY = cy;
                        for (const [nx, ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]) {
                            if (nx >= 0 && nx < W && ny >= 0 && ny < H && labels[ny*W+nx] === 0 && dil[ny*W+nx] === 0) {
                                labels[ny*W+nx] = lc; stack.push([nx, ny]);
                            }
                        }
                    }
                    regions.push(r);
                }
            }

            // Filter regions
            const total = W * H;
            const sig = regions.filter(r => {
                if (r.pixels < total * 0.003 || r.pixels > total * 0.55) return false;
                const bw = r.maxX - r.minX, bh = r.maxY - r.minY;
                if (bw < 5 || bh < 5) return false;
                if (r.pixels / (bw * bh) < 0.25) return false;
                if (Math.max(bw, bh) / Math.min(bw, bh) > 10) return false;
                return true;
            }).sort((a, b) => b.pixels - a.pixels);

            // Classify furniture (NO door detection from image)
            state.furniture = [];
            state.idCounter = 0;
            const types = classifyRegions(sig, W, H);
            types.forEach(type => addFurniture(type));
            setTimeout(() => generateLayout(), 150);

            statusEl.textContent = 'Local analysis: ' + types.length + ' furniture items detected';
            statusEl.classList.add('text-green-600');
            setTimeout(() => statusEl.classList.remove('text-green-600'), 5000);
        }, 50);
    }

    function classifyRegions(regions, imgW, imgH) {
        const items = [], used = new Set(), max = 12;
        for (let i = 0; i < Math.min(regions.length, 20) && items.length < max; i++) {
            const r = regions[i];
            const bw = r.maxX - r.minX, bh = r.maxY - r.minY;
            const asp = bw / (bh || 1), rel = r.pixels / (imgW * imgH);
            const bright = r.totalBright / r.pixels;
            const cr = r.totalR / r.pixels, cg = r.totalG / r.pixels, cb = r.totalB / r.pixels;
            const cx = (r.minX + r.maxX) / 2 / imgW, cy = (r.minY + r.maxY) / 2 / imgH;
            const wall = cx < 0.15 || cx > 0.85 || cy < 0.15 || cy > 0.85;
            const corner = (cx < 0.2 || cx > 0.8) && (cy < 0.2 || cy > 0.8);
            const center = cx > 0.3 && cx < 0.7 && cy > 0.3 && cy < 0.7;

            let t = null;
            if (rel > 0.08 && wall && !used.has('bed')) t = 'bed';
            else if (rel > 0.04 && corner && !used.has('wardrobe')) t = 'wardrobe';
            else if (rel > 0.035 && center && asp > 0.6 && asp < 1.8 && !used.has('table')) t = 'table';
            else if (asp > 2.2 && rel > 0.035 && !used.has('sofa')) t = 'sofa';
            else if (asp > 2.2 && rel > 0.02 && !used.has('tv')) t = 'tv';
            else if (asp < 0.45 && rel > 0.012 && wall && !used.has('bookshelf')) t = 'bookshelf';
            else if (rel > 0.015 && rel < 0.05 && bright < 130 && !used.has('desk')) t = 'desk';
            else if (rel > 0.015 && rel < 0.05 && !used.has('coffee')) t = 'coffee';
            else if (rel < 0.02 && rel > 0.004 && asp > 0.7 && asp < 1.4) t = 'chair';
            else if (rel < 0.02 && rel > 0.004) t = 'nightstand';

            if (t) { items.push(t); used.add(t); }
        }
        if (items.length < 3) {
            for (const d of ['sofa', 'table', 'chair', 'tv', 'bookshelf']) {
                if (!used.has(d) && items.length < 5) { items.push(d); used.add(d); }
            }
        }
        return items.length > 0 ? items : ['sofa', 'table', 'chair', 'chair', 'tv'];
    }

    // ===== ROOM MANAGEMENT =====
    function updateRoom() {
        const wFt = parseInt(document.getElementById('roomWidthFt').value) || 20;
        const wIn = parseInt(document.getElementById('roomWidthIn').value) || 0;
        const hFt = parseInt(document.getElementById('roomHeightFt').value) || 16;
        const hIn = parseInt(document.getElementById('roomHeightIn').value) || 0;
        const w = wFt + Math.min(11, Math.max(0, wIn)) / 12;
        const h = hFt + Math.min(11, Math.max(0, hIn)) / 12;
        state.roomWidth = Math.max(5, Math.min(50, Math.round(w * 2) / 2));
        state.roomHeight = Math.max(5, Math.min(50, Math.round(h * 2) / 2));
        const wD = wIn > 0 ? wFt + "'" + wIn + '"' : wFt + ' ft';
        const hD = hIn > 0 ? hFt + "'" + hIn + '"' : hFt + ' ft';
        document.getElementById('roomDimLabel').textContent = wD + ' \u00d7 ' + hD;
        state.furniture.forEach(item => {
            item.x = Math.max(0, Math.min(item.x, state.roomWidth - item.w));
            item.y = Math.max(0, Math.min(item.y, state.roomHeight - item.h));
        });
        resizeCanvas(); render();
        setStatus('Room updated to ' + wD + ' \u00d7 ' + hD);
    }

    // ===== OVERLAY =====
    function toggleOverlay() {
        state.showOverlay = document.getElementById('showOverlay').checked;
        document.getElementById('overlayOpacityWrap').classList.toggle('hidden', !state.showOverlay);
        render();
    }
    function setOverlayOpacity(val) { state.overlayOpacity = parseInt(val) / 100; render(); }

    // ===== ZOOM =====
    function zoomIn() { state.scale = Math.min(80, state.scale + 5); canvas.width = state.roomWidth * state.scale; canvas.height = state.roomHeight * state.scale; render(); }
    function zoomOut() { state.scale = Math.max(15, state.scale - 5); canvas.width = state.roomWidth * state.scale; canvas.height = state.roomHeight * state.scale; render(); }
    function resetZoom() { resizeCanvas(); render(); }

    // ===== EXPORT =====
    function downloadImage() {
        const link = document.createElement('a'); link.download = 'floorcraft-layout.png';
        link.href = canvas.toDataURL('image/png'); link.click(); setStatus('Image downloaded');
    }

    function exportPlacement() {
        if (state.furniture.length === 0) { setStatus('No furniture to export'); return; }
        let d = 'FloorCraft \u2014 Placement Report\n' + '='.repeat(40) + '\n';
        d += 'Room: ' + state.roomWidth + ' \u00d7 ' + state.roomHeight + ' ft\n';
        d += 'Doors: ' + state.doors.length + '\nItems: ' + state.furniture.length + '\n' + '='.repeat(40) + '\n\n';
        if (state.doors.length > 0) {
            d += 'DOORS:\n';
            state.doors.forEach((dr, i) => { d += '  ' + (i+1) + '. ' + dr.wall + ' wall \u2014 ' + dr.width + 'ft @ ' + dr.position + '% (clearance: ' + DOOR_CLEARANCE + 'ft)\n'; });
            d += '\n';
        }
        d += 'FURNITURE:\n';
        state.furniture.forEach((item, i) => {
            d += '  ' + (i+1) + '. ' + item.name + ' (' + item.w + '\u00d7' + item.h + ' ft)\n';
            d += '     Position: (' + item.x.toFixed(1) + ', ' + item.y.toFixed(1) + ') ft from top-left\n';
            d += '     ' + getWallProximity(item) + '\n\n';
        });
        d += '\nTIPS:\n- Doors have ' + DOOR_CLEARANCE + 'ft clearance\n- Double-click to rotate\n- Drag handle to resize\n';
        document.getElementById('exportData').textContent = d;
        document.getElementById('exportModal').classList.remove('hidden');
    }

    function getWallProximity(item) {
        const d = { 'Top': item.y, 'Left': item.x, 'Bottom': state.roomHeight - item.y - item.h, 'Right': state.roomWidth - item.x - item.w };
        const c = Object.entries(d).sort((a, b) => a[1] - b[1])[0];
        return c[1].toFixed(1) + ' ft from ' + c[0] + ' wall';
    }

    function closeModal() { document.getElementById('exportModal').classList.add('hidden'); }
    function copyExport() { navigator.clipboard.writeText(document.getElementById('exportData').textContent).then(() => setStatus('Copied')); closeModal(); }

    function clearAll() {
        state.furniture = []; state.doors = []; state.selectedId = null; state.idCounter = 0; state.doorIdCounter = 0;
        updateFurnitureList(); updateDoorList(); render(); setStatus('All cleared');
    }

    function setStatus(msg) { document.getElementById('statusBar').textContent = msg; }

    // ===== PUBLIC API =====
    return { init, addFurniture, removeFurniture, addDoor, removeDoor, generateLayout, updateRoom, handleFloorPlan, toggleOverlay, setOverlayOpacity, downloadImage, exportPlacement, closeModal, copyExport, clearAll, zoomIn, zoomOut, resetZoom };
})();

window.addEventListener('DOMContentLoaded', App.init);
