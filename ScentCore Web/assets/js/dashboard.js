import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { getFirestore, collection, getDocs, getDoc, doc, setDoc, deleteDoc, updateDoc, onSnapshot, addDoc, query, where, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// Firebase Config proporcionada
const firebaseConfig = {
    apiKey: "AIzaSyAB8Sdrp6IlyMhPnAeEzPCHvom4RHIAeZM",
    authDomain: "sarom-88c83.firebaseapp.com",
    projectId: "sarom-88c83",
    storageBucket: "sarom-88c83.firebasestorage.app",
    messagingSenderId: "371276721276",
    appId: "1:371276721276:web:a7fa4e718fcea105c7edf9",
    measurementId: "G-YKECYKLCG3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Estado Global
let rawMaterials = [];
let formulas = [];
let ticket = [];
let salesTotalToday = 0;
let salesHistory = [];
let userRole = 'vendedor';

const formatCOP = (val) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(val));

document.addEventListener("DOMContentLoaded", () => {
    /* =========================================
       SweetAlert & Theme Logic
       ========================================= */
    const fireSwal = (options) => {
        const isDark = document.body.classList.contains('dark-theme');
        return Swal.fire({
            background: isDark ? '#12141a' : '#ffffff',
            color: isDark ? '#f9fafb' : '#0a0a0a',
            confirmButtonColor: '#0066ff',
            cancelButtonColor: isDark ? '#374151' : '#9ca3af',
            customClass: {
                popup: 'compact-swal-popup'
            },
            ...options
        });
    };

    const themeToggleBtn = document.querySelector('.theme-toggle');
    const themeIcon = themeToggleBtn.querySelector('i');

    if (localStorage.getItem('perfume-theme') === 'dark') {
        document.body.classList.add('dark-theme');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
    }

    themeToggleBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        localStorage.setItem('perfume-theme', isDark ? 'dark' : 'light');

        if (isDark) themeIcon.classList.replace('fa-moon', 'fa-sun');
        else themeIcon.classList.replace('fa-sun', 'fa-moon');

        if (document.getElementById('app-wrapper').style.display !== 'none') {
            updateDashboard();
        }
    });

    // Live Clock for Dashboard Hero Header
    function updateLiveClock() {
        const clockElem = document.getElementById('dash-live-clock');
        if (clockElem) {
            const now = new Date();
            clockElem.textContent = now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
    }
    updateLiveClock();
    setInterval(updateLiveClock, 1000);


    /* =========================================
       Autenticación (Firebase)
       ========================================= */
    const loginWrapper = document.getElementById('login-wrapper');
    const appWrapper = document.getElementById('app-wrapper');
    const btnLogout = document.getElementById('btn-logout');

    const viewLogin = document.getElementById('view-login');
    const viewReg = document.getElementById('view-register');
    const viewForgot = document.getElementById('view-forgot');

    // Navegación en el Login
    document.getElementById('link-to-register').addEventListener('click', () => { viewLogin.style.display = 'none'; viewReg.style.display = 'block'; });
    document.getElementById('link-to-forgot').addEventListener('click', () => { viewLogin.style.display = 'none'; viewForgot.style.display = 'block'; });
    document.getElementById('link-back-login1').addEventListener('click', () => { viewReg.style.display = 'none'; viewLogin.style.display = 'block'; });
    document.getElementById('link-back-login2').addEventListener('click', () => { viewForgot.style.display = 'none'; viewLogin.style.display = 'block'; });

    // LOGIN
    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-password').value;
        const btn = e.target.querySelector('button');

        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Conectando...`;
        btn.disabled = true;

        signInWithEmailAndPassword(auth, email, pass)
            .then(() => { /* handled by onAuthStateChanged */ })
            .catch((err) => {
                fireSwal({ icon: 'error', title: 'Error de Login', text: 'Credenciales incorrectas o usuario no existe.' });
                btn.innerHTML = `<i class="fa-solid fa-arrow-right-to-bracket"></i> Conectar Terminal`;
                btn.disabled = false;
            });
    });

    // REGISTRO
    document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-password').value;
        const btn = e.target.querySelector('button');

        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Creando...`;
        btn.disabled = true;

        createUserWithEmailAndPassword(auth, email, pass)
            .then(async (cred) => {
                // Registrar rol por defecto en base de datos
                await setDoc(doc(db, 'users', cred.user.uid), {
                    email: cred.user.email,
                    role: 'users',
                    createdAt: new Date().toISOString()
                });
                fireSwal({ icon: 'success', title: 'Cuenta Creada', text: 'Te has registrado exitosamente en ScentCore.' });
            })
            .catch((err) => {
                fireSwal({ icon: 'error', title: 'Error de Registro', text: err.message });
                btn.innerHTML = `<i class="fa-solid fa-user-plus"></i> Generar Credencial`;
                btn.disabled = false;
            });
    });

    // RECUPERAR CONTRASEÑA
    document.getElementById('forgot-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value;
        const btn = e.target.querySelector('button');

        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Enviando...`;
        btn.disabled = true;

        sendPasswordResetEmail(auth, email)
            .then(() => {
                fireSwal({ icon: 'success', title: 'Enlace Enviado', text: 'Acércate a tu correo institucional para restablecer tu clave segura.' });
                viewForgot.style.display = 'none'; viewLogin.style.display = 'block';
                btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Enviar Enlace de Reseteo`;
                btn.disabled = false;
            })
            .catch((err) => {
                fireSwal({ icon: 'error', title: 'Error', text: err.message });
                btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Enviar Enlace de Reseteo`;
                btn.disabled = false;
            });
    });

    btnLogout.addEventListener('click', () => signOut(auth));
    const btnStoreLogout = document.getElementById('btn-store-logout');
    if (btnStoreLogout) {
        btnStoreLogout.addEventListener('click', () => signOut(auth));
    }

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            loginWrapper.style.display = 'none';

            const logBtn = document.querySelector('#login-form button');
            if (logBtn) {
                logBtn.innerHTML = `<i class="fa-solid fa-arrow-right-to-bracket"></i> Conectar Terminal`;
                logBtn.disabled = false;
            }

            // Consultar rol en Cloud Firestore
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    userRole = userDoc.data().role || 'vendedor';
                } else {
                    userRole = user.email.toLowerCase().includes('admin') ? 'admin' : 'vendedor';
                }
            } catch (e) {
                console.error("Error obteniendo rol", e);
                userRole = 'vendedor';
            }

            // Si el correo contiene 'admin', 'vendedor', 'saron' o 'scentcore', forzar rol staff/admin
            if (user.email.toLowerCase().includes('admin') || user.email.toLowerCase().includes('vendedor') || user.email.toLowerCase().includes('saron') || user.email.toLowerCase().includes('scentcore')) {
                if (userRole === 'users') userRole = 'admin';
            }

            // Todos los usuarios ingresan al Sistema POS / Control General
            document.getElementById('app-wrapper').style.display = 'flex';

            if (userRole === 'admin' || user.email.toLowerCase().includes('admin') || user.email.toLowerCase().includes('saron') || user.email.toLowerCase().includes('scentcore')) {
                document.querySelectorAll('.admin-only').forEach(el => el.style.display = '');
                document.getElementById('ui-user-name').innerText = "Administrador General";
                document.getElementById('ui-user-role').innerText = user.email;
            } else {
                document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
                document.getElementById('ui-user-name').innerText = "Vendedor";
                document.getElementById('ui-user-role').innerText = user.email;
            }

            // Iniciar sincronización de datos completa
            iniciarSyncSistemas();

        } else {
            loginWrapper.style.display = 'flex';
            document.getElementById('app-wrapper').style.display = 'none';

            const logBtn = document.querySelector('#login-form button');
            if (logBtn) {
                logBtn.innerHTML = `<i class="fa-solid fa-arrow-right-to-bracket"></i> Conectar Terminal`;
                logBtn.disabled = false;
            }
        }
    });

    /* =========================================
       Firebase Sync (onSnapshot)
       ========================================= */
    let unsubRM, unsubForm, unsubSales;

    function iniciarSyncSistemas() {
        // Stop previous listeners if any
        if (unsubRM) unsubRM();
        if (unsubForm) unsubForm();
        if (unsubSales) unsubSales();

        // Sync Materia Prima
        unsubRM = onSnapshot(collection(db, 'rawMaterials'), (snap) => {
            rawMaterials = snap.docs.map(doc => ({ fbId: doc.id, ...doc.data() }));
            renderRM();
            updateDashboard();
            populateFormEssencesDropdown();
            if (document.getElementById('sales').style.display === 'block') populatePOSSelects();
        });

        // Sync Formulaciones
        unsubForm = onSnapshot(collection(db, 'formulas'), (snap) => {
            formulas = snap.docs.map(doc => ({ fbId: doc.id, ...doc.data() }));
            renderFormulas();
            if (typeof renderStoreCatalog === 'function') renderStoreCatalog();
        });

        // Sync Historial de Ventas (Últimas 100)
        const qHistory = query(collection(db, 'sales'), orderBy('timestamp', 'desc'), limit(100));
        unsubSales = onSnapshot(qHistory, (snap) => {
            salesHistory = snap.docs.map(doc => ({ fbId: doc.id, ...doc.data() }));

            // Re-calcular total de hoy desde la memoria
            const today = new Date().toISOString().split('T')[0];
            salesTotalToday = salesHistory
                .filter(s => s.timestamp.startsWith(today))
                .reduce((acc, s) => acc + s.total, 0);

            renderSalesHistory();
            updateDashboard();
        });
    }

    /* =========================================
       Navigation
       ========================================= */
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.page-section');
    const topbarTitleMap = {
        'dashboard': 'Dashboard',
        'raw-materials': 'Materia Prima',
        'catalog': 'Catálogo de Fórmulas',
        'sales': 'Laboratorio / POS',
        'history': 'Historial de Ventas'
    };
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            sections.forEach(sec => sec.style.display = 'none');
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            document.getElementById(targetId).style.display = 'block';

            const topbarTitleEl = document.getElementById('topbar-page-title');
            if (topbarTitleEl && topbarTitleMap[targetId]) {
                topbarTitleEl.textContent = topbarTitleMap[targetId];
            }

            // Reset search states on tab switch
            const globalSearch = document.getElementById('global-search');
            if (globalSearch) globalSearch.value = "";
            const rmSearch = document.getElementById('rm-search');
            if (rmSearch) rmSearch.value = "";
            const posSearch = document.getElementById('pos-search-formula');
            if (posSearch) posSearch.value = "";

            if (targetId === 'dashboard') updateDashboard();
            if (targetId === 'raw-materials') renderRM();
            if (targetId === 'catalog') renderFormulas();
            if (targetId === 'history') renderSalesHistory();
            if (targetId === 'sales') {
                renderPOSFormulas();
                populatePOSSelects();
            }

            // Close mobile menu on tab navigation
            const sidebarEl = document.querySelector('.sidebar');
            const navOverlayEl = document.getElementById('nav-overlay');
            if (sidebarEl && navOverlayEl && window.innerWidth <= 992) {
                sidebarEl.classList.remove('active');
                navOverlayEl.style.display = 'none';
            }
        });
    });

    window.printTicket = () => {
        window.print();
    };

    /* =========================================
       Dashboard Stats & Real Calendar Analytics Hub
       ========================================= */
    let salesChartInstance = null;
    let dayOfWeekChartInstance = null;
    let isCalendarInit = false;

    function setupCalendarControls() {
        const monthInput = document.getElementById('stats-calendar-month');
        const dateInput = document.getElementById('stats-calendar-date');
        const yearSelect = document.getElementById('stats-year-select');
        if (!monthInput || !dateInput || !yearSelect) return;

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonthStr = String(now.getMonth() + 1).padStart(2, '0');
        const todayStr = now.toISOString().split('T')[0];

        // 1. Populates Years dynamically from salesHistory + current year (2024 to 2030)
        const yearsSet = new Set([currentYear, currentYear - 1, currentYear + 1]);
        salesHistory.forEach(s => {
            if (s.timestamp) {
                const yr = new Date(s.timestamp).getFullYear();
                if (!isNaN(yr)) yearsSet.add(yr);
            }
        });
        const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);

        const currentSelectedYear = yearSelect.value || currentYear;
        yearSelect.innerHTML = "";
        sortedYears.forEach(yr => {
            const opt = document.createElement('option');
            opt.value = yr;
            opt.innerText = `Año ${yr}`;
            if (parseInt(yr, 10) === parseInt(currentSelectedYear, 10)) opt.selected = true;
            yearSelect.appendChild(opt);
        });

        // 2. Initial values
        if (!monthInput.value) monthInput.value = `${currentYear}-${currentMonthStr}`;
        if (!dateInput.value) dateInput.value = todayStr;

        if (!isCalendarInit) {
            // Event Listener 1: Specific Date Picker
            dateInput.addEventListener('change', () => {
                if (dateInput.value) {
                    const [yr, mn] = dateInput.value.split('-');
                    monthInput.value = `${yr}-${mn}`;
                    yearSelect.value = yr;
                }
                updateFullAnalytics();
            });

            // Event Listener 2: Specific Month Picker
            monthInput.addEventListener('change', () => {
                if (monthInput.value) {
                    const [yr, mn] = monthInput.value.split('-');
                    yearSelect.value = yr;
                    const currentDay = dateInput.value ? dateInput.value.split('-')[2] : '01';
                    dateInput.value = `${yr}-${mn}-${currentDay}`;
                }
                updateFullAnalytics();
            });

            // Event Listener 3: Specific Year Selector Dropdown
            yearSelect.addEventListener('change', () => {
                const yr = yearSelect.value;
                const mn = monthInput.value ? monthInput.value.split('-')[1] : currentMonthStr;
                const dy = dateInput.value ? dateInput.value.split('-')[2] : '01';
                monthInput.value = `${yr}-${mn}`;
                dateInput.value = `${yr}-${mn}-${dy}`;
                updateFullAnalytics();
            });

            // Preset Buttons
            document.querySelectorAll('#stats-preset-tabs .inv-tab-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    document.querySelectorAll('#stats-preset-tabs .inv-tab-btn').forEach(b => b.classList.remove('active'));
                    const target = e.currentTarget;
                    target.classList.add('active');
                    const preset = target.getAttribute('data-preset');
                    const n = new Date();
                    const cYr = n.getFullYear();
                    const cMn = String(n.getMonth() + 1).padStart(2, '0');
                    const tStr = n.toISOString().split('T')[0];

                    if (preset === 'today' || preset === '15days') {
                        dateInput.value = tStr;
                        monthInput.value = `${cYr}-${cMn}`;
                        yearSelect.value = cYr;
                    } else if (preset === 'month') {
                        monthInput.value = `${cYr}-${cMn}`;
                        yearSelect.value = cYr;
                    } else if (preset === 'year') {
                        yearSelect.value = cYr;
                        monthInput.value = `${cYr}-${cMn}`;
                    }
                    updateFullAnalytics();
                });
            });
            isCalendarInit = true;
        }
    }

    function updateFullAnalytics() {
        setupCalendarControls();
        const monthInput = document.getElementById('stats-calendar-month');
        const dateInput = document.getElementById('stats-calendar-date');
        const yearSelect = document.getElementById('stats-year-select');

        const now = new Date();
        const selectedDateStr = dateInput && dateInput.value ? dateInput.value : now.toISOString().split('T')[0];
        const selectedYearMonthStr = monthInput && monthInput.value ? monthInput.value : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const selectedYear = yearSelect && yearSelect.value ? parseInt(yearSelect.value, 10) : now.getFullYear();

        const [selYr, selMn] = selectedYearMonthStr.split('-');
        const selectedDateObj = new Date(selectedDateStr + 'T12:00:00');

        const daysMap = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const selectedDayName = daysMap[selectedDateObj.getDay()];
        const todayDayElem = document.getElementById('stats-today-dayname');
        if (todayDayElem) todayDayElem.innerText = `${selectedDayName} (${selectedDateStr})`;

        // 1. VENTAS DÍA SELECCIONADO EN CALENDARIO
        const salesDayArr = salesHistory.filter(s => s.timestamp && s.timestamp.startsWith(selectedDateStr));
        const totalDay = salesDayArr.reduce((acc, s) => acc + s.total, 0);
        const bottlesDay = salesDayArr.reduce((acc, s) => acc + (s.ticketInfo ? s.ticketInfo.length : 0), 0);

        const valTodayElem = document.getElementById('stats-val-today');
        if (valTodayElem) valTodayElem.innerText = formatCOP(totalDay);
        const subTodayElem = document.getElementById('stats-sub-today');
        if (subTodayElem) subTodayElem.innerText = `${bottlesDay} perfume(s) despachados el ${selectedDateStr}`;

        // 2. VENTAS 15 DÍAS (QUINCENA DESDE LA FECHA ELEGIDA)
        const fifteenDaysAgo = new Date(selectedDateObj.getTime() - (15 * 24 * 60 * 60 * 1000));
        const sales15DaysArr = salesHistory.filter(s => {
            if (!s.timestamp) return false;
            const d = new Date(s.timestamp);
            return d >= fifteenDaysAgo && d <= new Date(selectedDateObj.getTime() + (24 * 60 * 60 * 1000));
        });
        const total15Days = sales15DaysArr.reduce((acc, s) => acc + s.total, 0);
        const profit15Days = sales15DaysArr.reduce((acc, s) => {
            const cost = s.ticketInfo ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0) : 0;
            return acc + (s.total - cost);
        }, 0);

        const val15Elem = document.getElementById('stats-val-15days');
        if (val15Elem) val15Elem.innerText = formatCOP(total15Days);
        const sub15Elem = document.getElementById('stats-sub-15days');
        if (sub15Elem) sub15Elem.innerText = `Utilidad Neta: ${formatCOP(profit15Days)}`;

        // 3. VENTAS MES SELECCIONADO EN CALENDARIO
        const salesMonthArr = salesHistory.filter(s => s.timestamp && s.timestamp.startsWith(selectedYearMonthStr));

        const totalMonth = salesMonthArr.reduce((acc, s) => acc + s.total, 0);
        const profitMonth = salesMonthArr.reduce((acc, s) => {
            const cost = s.ticketInfo ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0) : 0;
            return acc + (s.total - cost);
        }, 0);

        const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        const monthNameStr = monthNames[parseInt(selMn, 10) - 1];

        const labelMonthElem = document.getElementById('stats-label-month');
        if (labelMonthElem) labelMonthElem.innerText = `Ventas ${monthNameStr} ${selYr}`;
        const badgeMonthElem = document.getElementById('stats-badge-month');
        if (badgeMonthElem) badgeMonthElem.innerHTML = `<i class="fa-solid fa-calendar"></i> ${monthNameStr} ${selYr}`;

        const valMonthElem = document.getElementById('stats-val-month');
        if (valMonthElem) valMonthElem.innerText = formatCOP(totalMonth);
        const subMonthElem = document.getElementById('stats-sub-month');
        if (subMonthElem) subMonthElem.innerText = `Utilidad Neta: ${formatCOP(profitMonth)}`;

        // 4. VENTAS ACUMULADAS DEL AÑO FISCAL ELEGIDO
        const yearNumElem = document.getElementById('stats-year-num');
        if (yearNumElem) yearNumElem.innerText = selectedYear;

        const salesYearArr = salesHistory.filter(s => s.timestamp && s.timestamp.startsWith(String(selectedYear)));
        const totalYear = salesYearArr.reduce((acc, s) => acc + s.total, 0);
        const countYear = salesYearArr.length;

        const valYearElem = document.getElementById('stats-val-year');
        if (valYearElem) valYearElem.innerText = formatCOP(totalYear);
        const subYearElem = document.getElementById('stats-sub-year');
        if (subYearElem) subYearElem.innerText = `${countYear} venta(s) en ${selectedYear}`;

        // =========================================
        // CHART 1: VENTAS CLASIFICADAS POR DÍAS DE LA SEMANA (LUNES A DOMINGO)
        // =========================================
        const daysData = [0, 0, 0, 0, 0, 0, 0]; // 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun
        const daysLabels = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

        // Filter sales for the selected year and month range
        salesMonthArr.forEach(s => {
            if (!s.timestamp) return;
            const d = new Date(s.timestamp);
            let dayIdx = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
            let customIdx = (dayIdx === 0) ? 6 : dayIdx - 1; // Map Mon=0 .. Sun=6
            daysData[customIdx] += s.total;
        });

        // Peak Day calculation
        let peakVal = -1;
        let peakDayIndex = 0;
        daysData.forEach((val, idx) => {
            if (val > peakVal) {
                peakVal = val;
                peakDayIndex = idx;
            }
        });
        const peakDayBadge = document.getElementById('stats-peak-day-badge');
        if (peakDayBadge) {
            peakDayBadge.innerHTML = `<i class="fa-solid fa-fire"></i> Día Pico (${monthNameStr}): ${daysLabels[peakDayIndex]} (${formatCOP(peakVal)})`;
        }

        const ctxDayOfWeek = document.getElementById('dayOfWeekChart');
        if (ctxDayOfWeek) {
            if (dayOfWeekChartInstance) dayOfWeekChartInstance.destroy();
            const isDark = document.body.classList.contains('dark-theme');
            const gridColor = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
            const tickColor = isDark ? '#9ca3af' : '#6b7280';

            dayOfWeekChartInstance = new Chart(ctxDayOfWeek, {
                type: 'bar',
                data: {
                    labels: daysLabels,
                    datasets: [{
                        label: `Ventas en ${monthNameStr} ($ COP)`,
                        data: daysData,
                        backgroundColor: [
                            '#0066ff',
                            '#0033a0',
                            '#0066ff',
                            '#0033a0',
                            '#0066ff',
                            isDark ? '#ffffff' : '#0a0a0a',
                            '#0033a0'
                        ],
                        borderWidth: 0,
                        borderRadius: 6,
                        barPercentage: 0.55
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function (context) {
                                    return ' Total: ' + formatCOP(context.raw);
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            grid: { color: gridColor },
                            border: { display: false },
                            ticks: {
                                color: tickColor,
                                callback: function (val) { return '$' + (val / 1000) + 'k'; }
                            }
                        },
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: { color: tickColor }
                        }
                    }
                }
            });
        }

        // =========================================
        // CHART 2: RENDIMIENTO ANUAL DEL AÑO SELECCIONADO (12 MESES)
        // =========================================
        const monthsData = new Array(12).fill(0);
        salesYearArr.forEach(s => {
            if (!s.timestamp) return;
            const d = new Date(s.timestamp);
            monthsData[d.getMonth()] += s.total;
        });

        let maxMonthVal = -1;
        let maxMonthIdx = 0;
        monthsData.forEach((v, i) => {
            if (v > maxMonthVal) {
                maxMonthVal = v;
                maxMonthIdx = i;
            }
        });
        const bestMonthBadge = document.getElementById('stats-best-month-badge');
        if (bestMonthBadge) {
            bestMonthBadge.innerHTML = `<i class="fa-solid fa-star"></i> Mejor Mes ${selectedYear}: ${monthNames[maxMonthIdx]}`;
        }

        const ctxSales = document.getElementById('salesChart');
        if (ctxSales) {
            if (salesChartInstance) salesChartInstance.destroy();
            const isDark = document.body.classList.contains('dark-theme');
            const brandColor = '#0066ff';
            const brandColorBg = isDark ? 'rgba(0, 102, 255, 0.2)' : 'rgba(0, 102, 255, 0.1)';
            const gridColor = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
            const tickColor = isDark ? '#9ca3af' : '#6b7280';

            salesChartInstance = new Chart(ctxSales, {
                type: 'line',
                data: {
                    labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
                    datasets: [{
                        label: `Ventas ${selectedYear} ($ COP)`,
                        data: monthsData,
                        borderColor: brandColor,
                        backgroundColor: brandColorBg,
                        borderWidth: 3,
                        fill: true,
                        tension: 0.38,
                        pointBackgroundColor: isDark ? '#ffffff' : '#0a0a0a',
                        pointBorderColor: '#0066ff',
                        pointBorderWidth: 2,
                        pointRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function (ctx) { return ' Ventas: ' + formatCOP(ctx.raw); }
                            }
                        }
                    },
                    scales: {
                        y: {
                            grid: { color: gridColor },
                            border: { display: false },
                            ticks: {
                                color: tickColor,
                                callback: function (val) { return '$' + (val / 1000) + 'k'; }
                            }
                        },
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: { color: tickColor }
                        }
                    }
                }
            });
        }

        // =========================================
        // BUSINESS INTELLIGENCE: CLASIFICACIÓN POR LÍNEAS OLFATIVAS & TOP FRAGANCIAS
        // =========================================
        let damaSum = 0, cabSum = 0, uniSum = 0;
        let totalCostMonth = 0;
        const formulaSalesMap = {};

        salesMonthArr.forEach(s => {
            if (s.ticketInfo) {
                s.ticketInfo.forEach(item => {
                    totalCostMonth += (item.cost || 0);
                    const fname = item.desc || "Fragancia ScentCore";
                    if (!formulaSalesMap[fname]) formulaSalesMap[fname] = { count: 0, revenue: 0, gender: item.gender || 'Unisex' };
                    formulaSalesMap[fname].count += 1;
                    formulaSalesMap[fname].revenue += (item.price || 0);

                    const matchedFormula = formulas.find(f => f.name.toLowerCase() === fname.toLowerCase());
                    const gender = item.gender || (matchedFormula ? matchedFormula.gender : 'Unisex');

                    if (gender === 'Dama') damaSum += (item.price || 0);
                    else if (gender === 'Caballero') cabSum += (item.price || 0);
                    else uniSum += (item.price || 0);
                });
            }
        });

        const totalCategorySum = damaSum + cabSum + uniSum || 1;
        const damaPct = Math.round((damaSum / totalCategorySum) * 100);
        const cabPct = Math.round((cabSum / totalCategorySum) * 100);
        const uniPct = Math.round((uniSum / totalCategorySum) * 100);

        const damaValElem = document.getElementById('stats-line-dama-val');
        const damaBarElem = document.getElementById('stats-line-dama-bar');
        if (damaValElem && damaBarElem) {
            damaValElem.innerText = `${formatCOP(damaSum)} (${damaPct}%)`;
            damaBarElem.style.width = `${damaPct}%`;
        }

        const cabValElem = document.getElementById('stats-line-cab-val');
        const cabBarElem = document.getElementById('stats-line-cab-bar');
        if (cabValElem && cabBarElem) {
            cabValElem.innerText = `${formatCOP(cabSum)} (${cabPct}%)`;
            cabBarElem.style.width = `${cabPct}%`;
        }

        const uniValElem = document.getElementById('stats-line-uni-val');
        const uniBarElem = document.getElementById('stats-line-uni-bar');
        if (uniValElem && uniBarElem) {
            uniValElem.innerText = `${formatCOP(uniSum)} (${uniPct}%)`;
            uniBarElem.style.width = `${uniPct}%`;
        }

        // Top Perfume Calculation
        let topName = "--";
        let topCount = 0;
        let topRevenue = 0;

        Object.keys(formulaSalesMap).forEach(fname => {
            if (formulaSalesMap[fname].revenue > topRevenue) {
                topName = fname;
                topCount = formulaSalesMap[fname].count;
                topRevenue = formulaSalesMap[fname].revenue;
            }
        });

        const topNameElem = document.getElementById('stats-top-formula-name');
        const topSubElem = document.getElementById('stats-top-formula-sub');
        const topRevElem = document.getElementById('stats-top-formula-revenue');
        if (topNameElem && topSubElem && topRevElem) {
            if (topRevenue > 0) {
                topNameElem.innerText = topName;
                topSubElem.innerText = `${topCount} botella(s) despachada(s) en ${monthNameStr}`;
                topRevElem.innerText = formatCOP(topRevenue);
            } else {
                topNameElem.innerText = "Sin registros";
                topSubElem.innerText = `Sin ventas registradas en ${monthNameStr}`;
                topRevElem.innerText = "$0 COP";
            }
        }

        // Profit Margin % & Total Cost
        const marginPctElem = document.getElementById('stats-margin-pct');
        const costTotalElem = document.getElementById('stats-cost-total');
        if (marginPctElem && costTotalElem) {
            costTotalElem.innerText = formatCOP(totalCostMonth);
            if (totalMonth > 0) {
                const profitPct = Math.round(((totalMonth - totalCostMonth) / totalMonth) * 100);
                marginPctElem.innerText = `${profitPct}%`;
            } else {
                marginPctElem.innerText = "0%";
            }
        }
    }

    function updateDashboard() {
        const esenciasStock = rawMaterials.filter(r => r.type === 'esencia').reduce((acc, curr) => acc + (curr.stock || 0), 0);
        const basesStock = rawMaterials.filter(r => r.type === 'alcohol' || r.type === 'agua').reduce((acc, curr) => acc + (curr.stock || 0), 0);
        const frascosStock = rawMaterials.filter(r => r.type === 'frasco' || r.type === 'tapa').reduce((acc, curr) => acc + (curr.stock || 0), 0);
        const totalCapital = rawMaterials.reduce((acc, curr) => acc + ((curr.stock || 0) * (curr.cost || 0)), 0);

        const today = new Date().toISOString().split('T')[0];
        const salesTodayArr = salesHistory.filter(s => s.timestamp && s.timestamp.startsWith(today));
        const salesTotalToday = salesTodayArr.reduce((acc, s) => acc + s.total, 0);
        const profitToday = salesTodayArr.reduce((acc, s) => {
            const cost = s.ticketInfo ? s.ticketInfo.reduce((a, b) => a + (b.cost || 0), 0) : 0;
            return acc + (s.total - cost);
        }, 0);
        const bottlesToday = salesTodayArr.reduce((acc, s) => acc + (s.ticketInfo ? s.ticketInfo.length : 0), 0);

        const essencesElem = document.getElementById('dashboard-essences');
        if (essencesElem) essencesElem.innerText = (esenciasStock / 1000).toFixed(2) + " L";
        const baseElem = document.getElementById('dashboard-base');
        if (baseElem) baseElem.innerText = (basesStock / 1000).toFixed(2) + " L";
        const frascosElem = document.getElementById('dashboard-frascos');
        if (frascosElem) frascosElem.innerText = frascosStock + " und";
        const salesElem = document.getElementById('dashboard-sales');
        if (salesElem) salesElem.innerText = formatCOP(salesTotalToday);
        const capitalElem = document.getElementById('dashboard-total-capital');
        if (capitalElem) capitalElem.innerText = formatCOP(totalCapital);
        const profitElem = document.getElementById('dashboard-profit-today');
        if (profitElem) profitElem.innerText = formatCOP(profitToday);
        const bottlesElem = document.getElementById('dashboard-bottles-today');
        if (bottlesElem) bottlesElem.innerText = bottlesToday + " perfumes";

        const lowStock = rawMaterials.filter(r => (r.unit === 'ml' && r.stock <= 250) || (r.unit !== 'ml' && r.stock <= 20));
        const criticalElem = document.getElementById('dashboard-critical');
        if (criticalElem) criticalElem.innerText = lowStock.length;

        const lowStockList = document.getElementById('low-stock-list');
        if (lowStockList) {
            lowStockList.innerHTML = "";
            lowStock.forEach(item => {
                const isCritical = (item.unit === 'ml' && item.stock < 100) || (item.unit !== 'ml' && item.stock < 5);
                lowStockList.innerHTML += `
                    <li style="padding: 12px 0; border-bottom: 1px solid var(--border-glass); display: flex; justify-content: space-between; align-items:center;">
                        <span style="display:flex; align-items:center; gap:10px; font-weight:500; font-size:14px;">
                            <span style="width:28px; height:28px; border-radius:8px; background:${isCritical ? 'rgba(220,38,38,0.12)' : 'rgba(0,102,255,0.12)'}; color:${isCritical ? '#dc2626' : '#0066ff'}; display:inline-flex; justify-content:center; align-items:center; font-size:12px;">
                                <i class="fa-solid ${isCritical ? 'fa-triangle-exclamation' : 'fa-box-open'}"></i>
                            </span>
                            ${item.name}
                        </span>
                        <span class="status-badge ${isCritical ? 'alert' : ''}" style="${!isCritical ? 'background:rgba(0,102,255,0.1); color:#0066ff; border:1px solid rgba(0,102,255,0.25);' : ''}">${Math.round(item.stock)} ${item.unit}</span>
                    </li>`;
            });
            if (lowStock.length === 0) lowStockList.innerHTML = "<li class='text-muted' style='padding:24px; text-align:center;'><i class='fa-solid fa-circle-check' style='font-size:24px; color:var(--success); margin-bottom:8px; display:block;'></i> Todo el inventario en niveles óptimos.</li>";
        }

        updateNotifications();

        // Dashboard Recent Sales Table
        const recentTbody = document.getElementById('dashboard-recent-sales');
        if (recentTbody) {
            recentTbody.innerHTML = "";
            const latest5 = salesHistory.slice(0, 5);
            latest5.forEach(s => {
                const timeStr = new Date(s.timestamp).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
                const mainProd = s.ticketInfo && s.ticketInfo[0] ? s.ticketInfo[0] : { desc: 'Perfume', conc: 'N/A' };
                recentTbody.innerHTML += `
                    <tr style="border-bottom: 1px solid var(--border-glass);">
                        <td class="text-muted" style="font-size:12px;">${timeStr}</td>
                        <td style="font-weight:600;">${mainProd.desc} ${s.ticketInfo && s.ticketInfo.length > 1 ? '<small class="text-muted">(+' + (s.ticketInfo.length - 1) + ')</small>' : ''}</td>
                        <td>${mainProd.conc || 'N/A'}</td>
                        <td class="text-muted">${s.seller ? s.seller.split('@')[0] : 'POS'}</td>
                        <td style="text-align:right; font-weight:bold; color:var(--text-main);">${formatCOP(s.total)}</td>
                    </tr>
                `;
            });
            if (latest5.length === 0) recentTbody.innerHTML = "<tr><td colspan='5' class='text-muted' style='text-align:center; padding:20px;'>No hay actividad hoy. ¡Empiece a producir!</td></tr>";
        }

        // Render full analytics suite & time range statistics
        updateFullAnalytics();
    }

    /* =========================================
       Materia Prima Logic
       ========================================= */
    const rmTable = document.getElementById('rm-table-body');
    const rmFilter = document.getElementById('rm-filter');
    const rmSearch = document.getElementById('rm-search');

    const typeIcons = {
        'esencia': '✨', 'alcohol': '💧', 'fijador': '🔬', 'agua': '🧊', 'frasco': '🏺', 'tapa': '🔩', 'empaque': '📦'
    };

    let activeInvTabCategory = 'all';

    // Event listeners para pestañas de filtrado de inventario
    document.querySelectorAll('#rm-tabs-filter .inv-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#rm-tabs-filter .inv-tab-btn').forEach(b => b.classList.remove('active'));
            const targetBtn = e.currentTarget;
            targetBtn.classList.add('active');
            activeInvTabCategory = targetBtn.getAttribute('data-cat');
            rmFilter.value = activeInvTabCategory;
            renderRM();
        });
    });

    function renderRM() {
        rmTable.innerHTML = "";
        let filtered = rawMaterials.filter(r => {
            const safeName = r.name || 'Desconocido';
            const catVal = rmFilter.value || activeInvTabCategory;
            const mCat = catVal === 'all' || r.type === catVal;
            const mSec = safeName.toLowerCase().includes(rmSearch.value.toLowerCase());
            return mCat && mSec;
        });

        filtered.forEach(r => {
            const safeName = r.name || 'Desconocido';
            const stockVal = parseFloat(r.stock || 0);
            const isLow = (r.unit === 'ml' && stockVal <= 250) || (r.unit !== 'ml' && stockVal <= 20);

            // Cálculo de porcentaje de capacidad y clase de color
            const maxCap = (r.unit === 'ml') ? Math.max(1000, stockVal) : Math.max(100, stockVal);
            const pct = Math.min(100, Math.round((stockVal / maxCap) * 100));
            let fillClass = 'stock-fill-optimal';
            if (pct <= 20) fillClass = 'stock-fill-critical';
            else if (pct <= 50) fillClass = 'stock-fill-warning';

            rmTable.innerHTML += `
                <tr>
                    <td><span class="status-badge" style="background:var(--input-bg); border:1px solid var(--border-glass);">${typeIcons[r.type] || ''} ${(r.type || '').toUpperCase()}</span></td>
                    <td style="font-weight:500;">
                        ${safeName}
                        ${r.capacity ? `<span class="luxury-badge badge-gold" style="margin-left:6px;">${r.capacity} ml</span>` : ''}
                    </td>
                    <td style="min-width:180px;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span class="${isLow ? 'text-danger' : ''}" style="font-weight:bold; font-size:15px;">${Math.round(stockVal)} <small class="text-muted">${r.unit || ''}</small></span>
                            <span style="font-size:11px; color:var(--text-muted);">${pct}%</span>
                        </div>
                        <div class="stock-progress-track">
                            <div class="stock-progress-fill ${fillClass}" style="width: ${pct}%;"></div>
                        </div>
                    </td>
                    <td style="color:var(--text-muted); font-family:monospace;">${formatCOP(r.cost || 0)} / ${r.unit || ''}</td>
                    <td class="admin-only" style="display:${userRole === 'admin' ? '' : 'none'}; text-align:right;">
                        <button class="btn-text" style="color:var(--gold);" onclick="window.openQuickRestock('${r.fbId}')" title="Reabastecer Lote Rápido"><i class="fa-solid fa-plus-circle"></i></button>
                        <button class="btn-text" onclick="window.editRM('${r.fbId}')" title="Editar"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn-text text-danger" onclick="window.deleteRM('${r.fbId}')" title="Borrar"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });

        if (filtered.length === 0) {
            rmTable.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center; padding:40px;"><i class="fa-solid fa-box-open" style="font-size:24px; display:block; margin-bottom:8px;"></i>No hay insumos que coincidan con la categoría elegida.</td></tr>`;
        }
    }
    rmSearch.addEventListener('input', renderRM);
    rmFilter.addEventListener('change', renderRM);

    const modalRM = document.getElementById('modal-material');
    const formRM = document.getElementById('form-rm');

    document.getElementById('btn-add-material').addEventListener('click', () => {
        document.getElementById('modal-rm-title').innerText = "Ingresar Insumo al Laboratorio";
        formRM.reset(); document.getElementById('rm-id').value = "";
        modalRM.classList.add('active');
    });

    document.getElementById('rm-category').addEventListener('change', (e) => {
        const cat = e.target.value;
        const unitSel = document.getElementById('rm-unit');
        const capGroup = document.getElementById('rm-capacity-group');

        // Muestra campo capacidad para Frascos y Válvulas
        capGroup.style.display = (cat === 'frasco' || cat === 'tapa') ? 'block' : 'none';

        if (['esencia', 'alcohol', 'fijador', 'agua'].includes(cat)) {
            unitSel.value = 'ml';
        } else if (['frasco', 'tapa', 'empaque'].includes(cat)) {
            unitSel.value = 'pz';
        }
    });

    document.querySelectorAll('.close-modal-rm').forEach(btn => btn.addEventListener('click', () => modalRM.classList.remove('active')));

    // Auto-calculate visual per unit cost
    const inpStock = document.getElementById('rm-stock');
    const inpTotalCost = document.getElementById('rm-total-cost');
    const outDisplayCost = document.getElementById('rm-display-cost');

    const calculateUnitCost = () => {
        const s = parseFloat(inpStock.value) || 0;
        const tc = parseFloat(inpTotalCost.value) || 0;
        if (s > 0) {
            outDisplayCost.value = formatCOP(tc / s) + ' / uni';
        } else {
            outDisplayCost.value = '$0';
        }
    };
    inpStock.addEventListener('input', calculateUnitCost);
    inpTotalCost.addEventListener('input', calculateUnitCost);

    formRM.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idVal = document.getElementById('rm-id').value;
        const getType = document.getElementById('rm-category').value;
        const getName = document.getElementById('rm-name').value;
        const rmCapacity = parseInt(document.getElementById('rm-capacity').value) || 0;
        const rawStock = parseFloat(inpStock.value);
        const rawTotalCost = parseFloat(inpTotalCost.value);

        const submitBtn = formRM.querySelector('button[type="submit"]');
        submitBtn.innerHTML = "<i class='fa-solid fa-spin fa-spinner'></i> Guardando...";
        submitBtn.disabled = true;

        const newRM = {
            name: getName,
            type: getType,
            unit: document.getElementById('rm-unit').value,
            stock: rawStock,
            cost: (rawStock > 0) ? (rawTotalCost / rawStock) : 0
        };
        if (getType === 'frasco' || getType === 'tapa') newRM.capacity = rmCapacity;

        try {
            if (idVal) {
                await setDoc(doc(db, 'rawMaterials', idVal), newRM);
                fireSwal({ icon: 'success', title: 'Insumo Actualizado' });
            } else {
                await addDoc(collection(db, 'rawMaterials'), newRM);
                fireSwal({ icon: 'success', title: 'Nuevo Lote Ingresado' });
            }
        } catch (err) {
            console.error(err);
            fireSwal({ icon: 'error', title: 'Error', text: 'Error al comunicarse con la BD' });
        }

        submitBtn.innerHTML = "Registrar en Bases de Datos";
        submitBtn.disabled = false;
        modalRM.classList.remove('active');
    });

    window.editRM = (fbId) => {
        const i = rawMaterials.find(x => x.fbId === fbId);
        if (!i) return;
        document.getElementById('modal-rm-title').innerText = "Editar Insumo";
        document.getElementById('rm-id').value = i.fbId;
        document.getElementById('rm-name').value = i.name;
        document.getElementById('rm-category').value = i.type;
        document.getElementById('rm-unit').value = i.unit;

        // Handle Bottle/Value capacity display
        const hasCap = i.type === 'frasco' || i.type === 'tapa';
        document.getElementById('rm-capacity-group').style.display = hasCap ? 'block' : 'none';
        document.getElementById('rm-capacity').value = i.capacity || '';

        inpStock.value = i.stock;
        // Mathematical reversal: Total = Unit Cost * Stock
        inpTotalCost.value = Math.round(i.cost * i.stock);
        calculateUnitCost();

        modalRM.classList.add('active');
    };

    window.deleteRM = (fbId) => {
        fireSwal({ title: '¿Extraer del sistema?', text: 'Acción irreversible en Producción.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444' })
            .then(async (res) => {
                if (res.isConfirmed) {
                    await deleteDoc(doc(db, 'rawMaterials', fbId));
                }
            });
    };

    /* =========================================
       Reabastecimiento Rápido de Insumos
       ========================================= */
    const modalRestock = document.getElementById('modal-quick-restock');
    const formRestock = document.getElementById('form-quick-restock');

    window.openQuickRestock = (fbId) => {
        const item = rawMaterials.find(x => x.fbId === fbId);
        if (!item) return;
        document.getElementById('restock-rm-id').value = item.fbId;
        document.getElementById('restock-material-name').innerHTML = `<b>Insumo:</b> ${item.name} (Stock actual: <b style="color:var(--gold);">${Math.round(item.stock)} ${item.unit}</b>)`;
        document.getElementById('restock-amount').value = "";
        document.getElementById('restock-cost').value = "";
        modalRestock.classList.add('active');
    };

    document.querySelectorAll('.close-modal-restock').forEach(btn => {
        btn.addEventListener('click', () => modalRestock.classList.remove('active'));
    });

    if (formRestock) {
        formRestock.addEventListener('submit', async (e) => {
            e.preventDefault();
            const idVal = document.getElementById('restock-rm-id').value;
            const amountVal = parseFloat(document.getElementById('restock-amount').value) || 0;
            const costVal = parseFloat(document.getElementById('restock-cost').value) || 0;

            const item = rawMaterials.find(x => x.fbId === idVal);
            if (!item || amountVal <= 0) return;

            const submitBtn = formRestock.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.innerHTML = "<i class='fa-solid fa-spin fa-spinner'></i> Procesando...";

            const currentStock = parseFloat(item.stock || 0);
            const currentCost = parseFloat(item.cost || 0);
            const newTotalStock = currentStock + amountVal;
            // Cálculo del costo promedio ponderado
            const newAverageCost = ((currentStock * currentCost) + costVal) / newTotalStock;

            try {
                await updateDoc(doc(db, 'rawMaterials', idVal), {
                    stock: newTotalStock,
                    cost: newAverageCost
                });
                fireSwal({ icon: 'success', title: 'Inventario Reabastecido', text: `Se sumaron +${amountVal} ${item.unit} a ${item.name}.` });
                modalRestock.classList.remove('active');
            } catch (err) {
                console.error(err);
                fireSwal({ icon: 'error', title: 'Error al Reabastecer', text: err.message });
            }

            submitBtn.disabled = false;
            submitBtn.innerHTML = "<i class='fa-solid fa-plus-circle'></i> Confirmar Entrada";
        });
    }

    /* =========================================
       Catalog Formulas
       ========================================= */
    const fGrid = document.getElementById('formulas-grid');
    let currentGenderFilter = 'all';

    const catalogSearchInput = document.getElementById('catalog-search');
    if (catalogSearchInput) {
        catalogSearchInput.addEventListener('input', () => renderFormulas());
    }

    document.querySelectorAll('#formula-gender-tabs .inv-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#formula-gender-tabs .inv-tab-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentGenderFilter = e.currentTarget.getAttribute('data-gender');
            renderFormulas();
        });
    });

    window.useFormulaInPOS = (fbId) => {
        const navSales = document.querySelector('.nav-item[data-target="sales"]');
        if (navSales) navSales.click();
        setTimeout(() => {
            window.selectPOSFormula(fbId);
        }, 80);
    };

    function renderFormulas(filterQuery = "") {
        fGrid.innerHTML = "";
        const searchInputVal = catalogSearchInput ? catalogSearchInput.value.toLowerCase().trim() : filterQuery.toLowerCase().trim();

        const filteredFormulas = formulas.filter(f => {
            const es = rawMaterials.find(r => r.fbId === f.essenceId);
            const nameMatch = (f.name || '').toLowerCase().includes(searchInputVal);
            const genderMatch = (f.gender || '').toLowerCase().includes(searchInputVal);
            const essenceMatch = es ? (es.name || '').toLowerCase().includes(searchInputVal) : false;
            const notesMatch = ((f.topNotes || '') + (f.heartNotes || '') + (f.baseNotes || '')).toLowerCase().includes(searchInputVal);

            const textPass = nameMatch || genderMatch || essenceMatch || notesMatch;

            let genderPass = true;
            if (currentGenderFilter !== 'all') {
                genderPass = (f.gender === currentGenderFilter);
            }
            return textPass && genderPass;
        });

        filteredFormulas.forEach(f => {
            const es = rawMaterials.find(r => r.fbId === f.essenceId);
            const genderClass = f.gender === 'Dama' ? 'gender-dama' : (f.gender === 'Caballero' ? 'gender-caballero' : 'gender-unisex');
            const genderIcon = f.gender === 'Dama' ? 'fa-venus' : (f.gender === 'Caballero' ? 'fa-mars' : 'fa-mars-stroke-up');

            let essenceStatusBadge = "";
            if (!es) {
                essenceStatusBadge = `<span class="badge" style="position:relative; top:0; background:var(--alert);">Sin Esencia Base</span>`;
            } else if ((es.stock || 0) <= 0) {
                essenceStatusBadge = `<span class="badge" style="position:relative; top:0; background:var(--alert);">Agotado (${Math.round(es.stock || 0)}ml)</span>`;
            } else if ((es.stock || 0) <= 200) {
                essenceStatusBadge = `<span class="badge" style="position:relative; top:0; background:orange;">Stock Bajo (${Math.round(es.stock)}ml)</span>`;
            } else {
                essenceStatusBadge = `<span class="status-badge success" style="padding:2px 8px; font-size:10px;"><i class="fa-solid fa-check"></i> Disponible (${Math.round(es.stock)}ml)</span>`;
            }

            const topNotesStr = f.topNotes ? f.topNotes.split(',').map(n => `<span class="olfactory-tag">${n.trim()}</span>`).join('') : '<span class="text-muted" style="font-size:11px;">No especificadas</span>';
            const heartNotesStr = f.heartNotes ? f.heartNotes.split(',').map(n => `<span class="olfactory-tag">${n.trim()}</span>`).join('') : '<span class="text-muted" style="font-size:11px;">No especificadas</span>';
            const baseNotesStr = f.baseNotes ? f.baseNotes.split(',').map(n => `<span class="olfactory-tag">${n.trim()}</span>`).join('') : '<span class="text-muted" style="font-size:11px;">No especificadas</span>';

            fGrid.innerHTML += `
                <div class="product-card glass-card">
                    <div class="product-img-ph">
                        <i class="fa-solid fa-spray-can-sparkles"></i>
                        <span class="gender-badge ${genderClass}" style="position:absolute; top:10px; right:10px;">
                            <i class="fa-solid ${genderIcon}"></i> ${f.gender || 'Unisex'}
                        </span>
                        <span class="luxury-badge badge-blue" style="position:absolute; bottom:10px; left:10px; background:rgba(0,0,0,0.65); color:#ffffff; border-color:rgba(255,255,255,0.2); backdrop-filter:blur(4px);">
                            <i class="fa-solid fa-hourglass-half"></i> ${f.macerationDays || 30} días maceración
                        </span>
                    </div>
                    
                    <div class="product-title" style="font-size:17px; font-weight:700;" title="${f.name || ''}">${f.name || 'Fórmula Sin Nombre'}</div>
                    
                    <div style="font-size:12px; margin-top:8px; border-top:1px solid var(--border-glass); padding-top:10px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                            <span class="text-muted"><i class="fa-solid fa-droplet text-gold"></i> Esencia Base:</span>
                            ${essenceStatusBadge}
                        </div>
                        <b style="color:var(--text-main); font-size:13px; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${es ? (es.name || 'Desconocido') : 'No asignada'}</b>
                    </div>

                    <!-- Pirámide Olfativa Accordion -->
                    <div class="olfactory-container">
                        <div class="olfactory-tier">
                            <span class="olfactory-label">☀️ Salida</span>
                            <div class="olfactory-tags">${topNotesStr}</div>
                        </div>
                        <div class="olfactory-tier">
                            <span class="olfactory-label">💖 Corazón</span>
                            <div class="olfactory-tags">${heartNotesStr}</div>
                        </div>
                        <div class="olfactory-tier">
                            <span class="olfactory-label">🪵 Fondo</span>
                            <div class="olfactory-tags">${baseNotesStr}</div>
                        </div>
                    </div>

                    <div style="font-size:11px; margin-top:12px; background:var(--input-bg); padding:10px; border-radius:8px; border:1px solid var(--border-glass); line-height:1.6;">
                        <div style="font-weight:700; color:var(--text-muted); margin-bottom:4px; display:flex; align-items:center; gap:5px;">
                            <i class="fa-solid fa-star text-gold"></i> Formulaciones ScentCore
                        </div>
                        <div style="display:flex; flex-direction:column; gap:2px;">
                            <div style="display:flex; justify-content:space-between;">
                                <span class="text-muted">Esencia Pura:</span>
                                <b style="color:var(--text-main);">70% Extrait</b>
                            </div>
                            <div style="display:flex; justify-content:space-between;">
                                <span class="text-muted">Enriquecido:</span>
                                <b style="color:var(--text-main);">Fijador + Feromonas + Musk</b>
                            </div>
                        </div>
                    </div>

                    <div class="product-actions" style="margin-top:16px; gap:8px;">
                        <button class="btn-primary" style="flex:2; justify-content:center; padding:8px 12px; font-size:13px;" onclick="window.useFormulaInPOS('${f.fbId}')">
                            <i class="fa-solid fa-flask"></i> Preparar en POS
                        </button>
                        ${userRole === 'admin' ? `
                            <button class="btn-delete" style="flex:1; padding:8px 10px; font-size:13px;" onclick="window.deleteFormula('${f.fbId}')" title="Eliminar de catálogo">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
        if (filteredFormulas.length === 0) {
            fGrid.innerHTML = `<div class="text-muted" style="grid-column: 1/-1; text-align:center; padding:50px;"><i class="fa-solid fa-box-open" style="font-size:32px; display:block; margin-bottom:10px;"></i>No se encontraron fórmulas con ese criterio.</div>`;
        }
        if (document.getElementById('sales').style.display === 'block') renderPOSFormulas();
    }

    const modalForm = document.getElementById('modal-formula');
    function populateFormEssencesDropdown() {
        const sel = document.getElementById('form-essence');
        sel.innerHTML = "<option value='' disabled selected>-- Elige Esencia Pura Relacionada --</option>";
        rawMaterials.filter(r => r.type === 'esencia').forEach(e => {
            const safeName = e.name || 'Esencia Sin Nombre';
            sel.innerHTML += `<option value="${e.fbId}">${safeName} (Disp: ${Math.round(e.stock || 0)}ml)</option>`;
        });
    }

    document.getElementById('btn-add-formula').addEventListener('click', () => {
        document.getElementById('form-formula').reset();
        document.getElementById('form-id').value = "";
        modalForm.classList.add('active');
    });
    document.querySelectorAll('.close-modal-form').forEach(btn => btn.addEventListener('click', () => modalForm.classList.remove('active')));

    document.getElementById('form-formula').addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = modalForm.querySelector('button[type="submit"]');
        submitBtn.innerHTML = "<i class='fa-solid fa-spin fa-spinner'></i>";
        submitBtn.disabled = true;

        const newData = {
            name: document.getElementById('form-name').value,
            gender: document.getElementById('form-gender').value,
            essenceId: document.getElementById('form-essence').value,
            topNotes: document.getElementById('form-top-notes') ? document.getElementById('form-top-notes').value : "",
            heartNotes: document.getElementById('form-heart-notes') ? document.getElementById('form-heart-notes').value : "",
            baseNotes: document.getElementById('form-base-notes') ? document.getElementById('form-base-notes').value : "",
            macerationDays: parseInt(document.getElementById('form-maceration-days') ? document.getElementById('form-maceration-days').value : 30) || 30
        };

        try {
            await addDoc(collection(db, 'formulas'), newData);
            fireSwal({ icon: 'success', title: 'Fórmula Intelectual Creada' });
        } catch (e) {
            console.error(e);
            fireSwal({ icon: 'error', title: 'Error de Red' });
        }
        submitBtn.innerHTML = "Guardar en Catálogo";
        submitBtn.disabled = false;
        modalForm.classList.remove('active');
    });

    window.deleteFormula = (fbId) => {
        fireSwal({ title: '¿Eliminar fórmula de Producción?', icon: 'warning', showCancelButton: true })
            .then(async (res) => {
                if (res.isConfirmed) await deleteDoc(doc(db, 'formulas', fbId));
            });
    };

    /* =========================================
       POS: Master Formula Engine
       ========================================= */
    let currentPosFormula = null;

    function renderPOSFormulas(filterStr = "") {
        const cf = document.getElementById('pos-formula-catalog');
        cf.innerHTML = "";
        formulas.filter(f => {
            const fname = f.name || 'Formula';
            return fname.toLowerCase().includes(filterStr.toLowerCase());
        }).forEach(f => {
            const fname = f.name || 'Formula';
            const isSelected = currentPosFormula && currentPosFormula.fbId === f.fbId;
            const genderClass = f.gender === 'Dama' ? 'gender-dama' : (f.gender === 'Caballero' ? 'gender-caballero' : 'gender-unisex');

            cf.innerHTML += `
                <div class="pos-item-card ${isSelected ? 'selected' : ''}" onclick="window.selectPOSFormula('${f.fbId}')">
                    <i class="fa-solid fa-flask pos-item-icon"></i>
                    <div class="pos-item-title" title="${fname}">${fname}</div>
                    <span class="gender-badge ${genderClass}" style="font-size:9px; padding:2px 8px; margin-top:4px;">${f.gender || 'Unisex'}</span>
                </div>
            `;
        });
    }
    document.getElementById('pos-search-formula').addEventListener('input', (e) => renderPOSFormulas(e.target.value));

    function populatePOSSelects() {
        const bFrasco = document.getElementById('builder-frasco');
        bFrasco.innerHTML = "<option value='' disabled selected>-- Selecciona Envase --</option>";
        rawMaterials.filter(r => r.type === 'frasco' && r.stock > 0).forEach(b => {
            const retailStr = b.retailPrice ? `Venta: ${formatCOP(b.retailPrice)}` : `Venta: No fijada`;
            bFrasco.innerHTML += `<option value="${b.fbId}" data-cap="${b.capacity || 50}">${b.name} (${b.capacity || 50}ml) | ${retailStr}</option>`;
        });
        document.getElementById('builder-tapa').innerHTML = "<option value=''>-- Selecciona primero un envase --</option>";
    }

    function populatePOSTapas(capSelected) {
        const bTapa = document.getElementById('builder-tapa');
        bTapa.innerHTML = "<option value=''>-- Uso sin Tapa/Válvula --</option>";

        rawMaterials.filter(r => {
            if (r.stock <= 0) return false;
            if (r.type === 'empaque') return true; // Empaques siempre visibles
            if (r.type === 'tapa') {
                // Si la tapa tiene capacidad definida, filtrar. Si es 0/null, es universal.
                return !r.capacity || r.capacity == capSelected;
            }
            return false;
        }).forEach(b => {
            const capTag = b.capacity ? `[${b.capacity}ml] ` : '';
            bTapa.innerHTML += `<option value="${b.fbId}">${capTag}${b.name} | ${formatCOP(b.cost)}</option>`;
        });
    }

    document.getElementById('builder-frasco').addEventListener('change', (e) => {
        const opt = e.target.options[e.target.selectedIndex];
        const cap = opt.getAttribute('data-cap');
        populatePOSTapas(cap);
        updateBuilderEngine();
    });

    window.selectPOSFormula = (fbId) => {
        currentPosFormula = formulas.find(f => f.fbId === fbId);
        document.getElementById('no-formula-msg').style.display = 'none';
        document.getElementById('builder-title').innerHTML = `<span class="step-badge-mini">2</span> Mezlclando: <span style="color:var(--text-main); font-family:var(--font-serif);">${currentPosFormula.name}</span>`;
        renderPOSFormulas(document.getElementById('pos-search-formula') ? document.getElementById('pos-search-formula').value : "");
        updateBuilderEngine();

        // Highlight Step 2
        document.querySelectorAll('.lab-step-card').forEach(c => c.classList.remove('active'));
        const step2 = document.getElementById('step-indicator-2');
        if (step2) step2.classList.add('active');
    };

    document.querySelectorAll('.builder-select').forEach(sel => {
        sel.addEventListener('change', updateBuilderEngine);
    });

    function calculateRecipe() {
        if (!currentPosFormula) return null;
        const bFrascoVal = document.getElementById('builder-frasco').value;
        if (!bFrascoVal) return null;

        const frascoObj = rawMaterials.find(r => r.fbId === bFrascoVal);
        const tapaId = document.getElementById('builder-tapa').value;
        const tapaObj = tapaId ? rawMaterials.find(r => r.fbId === tapaId) : null;

        const frascoOpts = document.getElementById('builder-frasco');
        const totalSizeMl = parseInt(frascoOpts.options[frascoOpts.selectedIndex].getAttribute('data-cap'));

        const pctEsencia = parseFloat(document.getElementById('builder-conc').value) / 100;
        const pctFijador = parseFloat(document.getElementById('builder-fij').value) / 100;
        const pctAlcohol = 1.0 - (pctEsencia + pctFijador);

        const volEsencia = totalSizeMl * pctEsencia;
        const volFijador = totalSizeMl * pctFijador;
        const volAlcohol = totalSizeMl * pctAlcohol;

        const esenciaObj = rawMaterials.find(r => r.fbId === currentPosFormula.essenceId);
        const autoAlcohol = rawMaterials.find(r => r.type === 'alcohol');
        const autoFijador = rawMaterials.find(r => r.type === 'fijador');

        let costSum = 0;

        const calcItem = (obj, vol) => {
            if (!obj) return;
            costSum += (obj.cost * vol);
        };

        calcItem(frascoObj, 1);
        calcItem(tapaObj, 1);
        calcItem(esenciaObj, volEsencia);
        calcItem(autoAlcohol, volAlcohol);
        if (volFijador > 0) calcItem(autoFijador, volFijador);

        return {
            totalSizeMl,
            volEsencia, volFijador, volAlcohol, costSum,
            frascoObj, tapaObj, esenciaObj, autoAlcohol, autoFijador
        };
    }

    function updateBuilderEngine() {
        const recipeList = document.getElementById('builder-resume');
        const calc = calculateRecipe();
        const btnCart = document.getElementById('btn-add-to-cart');

        if (!calc) {
            recipeList.innerHTML = "<div class='text-muted' style='text-align:center; padding:20px;'><i class='fa-solid fa-vial-circle-check' style='font-size:24px; display:block; margin-bottom:8px;'></i>Selecciona envase y parámetros arriba para ver la formulación exacta.</div>";
            document.getElementById('builder-costo').innerText = "Costo M.P: $0";
            btnCart.disabled = true;
            return;
        }

        let isPossible = true;
        let html = "";

        const checkItem = (name, requiredVol, matchedObj, icon) => {
            if (requiredVol === 0) return "";
            if (!matchedObj) {
                isPossible = false;
                return `
                <div class="recipe-ingredient-row missing">
                    <span><i class="${icon} text-danger" style="margin-right:8px;"></i><b>${name}:</b></span>
                    <span class="badge" style="position:relative; top:0; background:var(--alert);">Sin Insumo Base en Inventario</span>
                </div>`;
            }

            const hasStock = matchedObj.stock >= requiredVol;
            if (!hasStock) isPossible = false;

            const unitCost = matchedObj.cost * requiredVol;

            return `
            <div class="recipe-ingredient-row ${hasStock ? '' : 'missing'}">
                <div style="display:flex; align-items:center; gap:8px;">
                    <i class="${icon} text-gold" style="width:16px; text-align:center;"></i>
                    <span style="font-weight:600;">${matchedObj.name.substring(0, 28)}${matchedObj.name.length > 28 ? '...' : ''}</span>
                </div>
                <div style="display:flex; align-items:center; gap:12px;">
                    <span style="font-family:monospace; background:var(--hover-bg); padding:2px 8px; border-radius:6px; font-weight:bold;">
                        -${requiredVol.toFixed(1)} ${matchedObj.unit}
                    </span>
                    <span style="font-size:12px; color:var(--text-muted);">${formatCOP(unitCost)}</span>
                    ${hasStock
                    ? '<span class="status-badge success" style="padding:2px 6px; font-size:10px;"><i class="fa-solid fa-check"></i> Stock OK</span>'
                    : '<span class="badge" style="position:relative; top:0; background:var(--alert);">Agotado</span>'}
                </div>
            </div>`;
        };

        html += checkItem('Envase', 1, calc.frascoObj, 'fa-solid fa-flask');
        html += checkItem('Tapa/Válvula', calc.tapaObj ? 1 : 0, calc.tapaObj, 'fa-solid fa-box');
        html += checkItem('Esencia Concentrada', calc.volEsencia, calc.esenciaObj, 'fa-solid fa-droplet');
        html += checkItem('Alcohol Portador', calc.volAlcohol, calc.autoAlcohol, 'fa-solid fa-wine-bottle');
        html += checkItem('Fijador Activo', calc.volFijador, calc.autoFijador, 'fa-solid fa-microscope');

        if (isPossible) {
            html += `
            <div class="recipe-ingredient-row">
                <div style="display:flex; align-items:center; gap:8px;">
                    <i class="fa-solid fa-magic text-gold" style="width:16px; text-align:center;"></i>
                    <span style="font-weight:600;">Feromonas + Musk Tahara</span>
                </div>
                <div style="display:flex; align-items:center; gap:12px;">
                    <span style="font-size:12px; color:var(--gold);">¡Incluido Premium!</span>
                </div>
            </div>`;
        }

        recipeList.innerHTML = html;
        document.getElementById('builder-costo').innerHTML = `Costo Insumos: <b style="color:var(--gold);">${formatCOP(calc.costSum)}</b>`;

        btnCart.disabled = !isPossible;

        if (isPossible) {
            let suggested = 0;
            if (calc.frascoObj && calc.frascoObj.retailPrice) {
                suggested = calc.frascoObj.retailPrice;
            } else if (calc.totalSizeMl === 30) {
                suggested = 15000;
            } else if (calc.totalSizeMl === 60) {
                suggested = 25000;
            } else if (calc.totalSizeMl === 100) {
                suggested = 35000;
            } else {
                suggested = (calc.totalSizeMl / 30) * 15000;
            }
            document.getElementById('builder-price').value = suggested;
        }
    }


    document.getElementById('btn-add-to-cart').addEventListener('click', () => {
        const calc = calculateRecipe();
        const priceUser = parseFloat(document.getElementById('builder-price').value);
        if (!calc || isNaN(priceUser)) return;

        let desc = `${currentPosFormula.name} (${calc.totalSizeMl}ml)`;
        let concName = document.getElementById('builder-conc').options[document.getElementById('builder-conc').selectedIndex].text;

        let deductArr = [];
        if (calc.frascoObj) deductArr.push({ fbId: calc.frascoObj.fbId, qty: 1 });
        if (calc.tapaObj) deductArr.push({ fbId: calc.tapaObj.fbId, qty: 1 });
        if (calc.esenciaObj && calc.volEsencia > 0) deductArr.push({ fbId: calc.esenciaObj.fbId, qty: calc.volEsencia });
        if (calc.autoAlcohol && calc.volAlcohol > 0) deductArr.push({ fbId: calc.autoAlcohol.fbId, qty: calc.volAlcohol });
        if (calc.autoFijador && calc.volFijador > 0) deductArr.push({ fbId: calc.autoFijador.fbId, qty: calc.volFijador });

        ticket.push({
            desc: desc,
            conc: concName,
            cost: calc.costSum,
            price: priceUser,
            deductions: deductArr
        });

        document.getElementById('no-formula-msg').style.display = 'flex';
        currentPosFormula = null;
        document.getElementById('builder-price').value = "";
        document.getElementById('builder-frasco').value = "";
        updateBuilderEngine();
        renderTicketUI();

        // Highlight Step 3
        document.querySelectorAll('.lab-step-card').forEach(c => c.classList.remove('active'));
        const step3 = document.getElementById('step-indicator-3');
        if (step3) step3.classList.add('active');
    });

    /* =========================================
       Sales History & Audit
       ========================================= */
    function renderSalesHistory(filterQuery = "") {
        const tbody = document.getElementById('history-table-body');
        if (!tbody) return;
        tbody.innerHTML = "";

        if (salesHistory.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center; padding:50px;">Aún no hay registros de ventas para mostrar.</td></tr>`;
            return;
        }

        const query = filterQuery.toLowerCase().trim();
        const filteredHistory = salesHistory.filter(s => {
            const date = new Date(s.timestamp).toLocaleString('es-CO', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
            const details = s.ticketInfo.map(ti => ti.desc).join(" + ");
            const seller = s.seller ? s.seller.split('@')[0] : 'POS';
            return date.toLowerCase().includes(query) ||
                details.toLowerCase().includes(query) ||
                seller.toLowerCase().includes(query) ||
                String(s.total).includes(query);
        });

        if (filteredHistory.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-muted" style="text-align:center; padding:50px;">No se encontraron ventas con el criterio de búsqueda.</td></tr>`;
            return;
        }

        filteredHistory.forEach(s => {
            const date = new Date(s.timestamp).toLocaleString('es-CO', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
            const details = s.ticketInfo.map(ti => ti.desc).join(" + ");
            const totalCost = s.ticketInfo.reduce((acc, curr) => acc + curr.cost, 0);
            const profit = s.total - totalCost;

            tbody.innerHTML += `
                <tr class="history-row">
                    <td style="font-family:monospace; font-size:12px;">${date}</td>
                    <td style="font-weight:500; max-width:250px;">${details}</td>
                    <td style="color:var(--text-main); font-weight:bold;">${formatCOP(s.total)}</td>
                    <td class="admin-only" style="color:var(--text-muted); display:${userRole === 'admin' ? '' : 'none'};">${formatCOP(totalCost)}</td>
                    <td class="admin-only" style="color:var(--success); font-weight:bold; display:${userRole === 'admin' ? '' : 'none'};">${formatCOP(profit)}</td>
                    <td style="text-align:right;">
                        <button class="btn-text" style="color:#0066ff; padding:4px 10px; border:1px solid rgba(0,102,255,0.3); border-radius:8px; font-size:12px;" onclick="window.viewHistoricalReceipt('${s.fbId}')" title="Ver / Imprimir Recibo">
                            <i class="fa-solid fa-receipt"></i> Recibo
                        </button>
                        ${userRole === 'admin' ? `
                            <button class="btn-text text-danger" onclick="window.deleteSale('${s.fbId}')" title="Anular Transacción" style="padding:4px 8px; margin-left:4px;"><i class="fa-solid fa-trash-can"></i></button>
                        ` : ''}
                    </td>
                </tr>
            `;
        });
    }

    window.deleteSale = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: '¿Anular Venta?',
            text: "Se eliminará del historial permanentemente. (No devuelve stock)",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, Anular',
            cancelButtonText: 'No'
        });
        if (!isConfirmed) return;
        try {
            await deleteDoc(doc(db, 'sales', id));
            fireSwal({ icon: 'success', title: 'Venta Anulada' });
        } catch (e) { console.error(e); }
    };

    /* =========================================
       Final POS Ticket
       ========================================= */
    function renderTicketUI() {
        const tbody = document.getElementById('pos-ticket-body');
        tbody.innerHTML = "";

        let sumPrice = 0;
        let sumCost = 0;

        if (ticket.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center; padding:40px;"><i class="fa-solid fa-receipt" style="font-size:28px; margin-bottom:10px; display:block; color:var(--text-muted);"></i> El ticket está vacío. Prepara fórmulas arriba para añadirlas.</td></tr>`;
            document.getElementById('btn-process-ticket').disabled = true;
        } else {
            ticket.forEach((item, idx) => {
                sumPrice += item.price;
                sumCost += item.cost;
                const margin = item.price - item.cost;
                const marginPct = item.price > 0 ? (margin / item.price) * 100 : 0;

                tbody.innerHTML += `
                    <tr>
                        <td style="font-weight:700; font-size:15px; color:var(--text-main);">
                            <i class="fa-solid fa-spray-can text-gold" style="margin-right:8px;"></i>${item.desc}
                            <span class="text-muted" style="font-size:12px; display:block; font-weight:normal;">${item.conc}</span>
                        </td>
                        <td class="text-muted" style="font-family:monospace;">${formatCOP(item.cost)}</td>
                        <td style="color:var(--gold); font-weight:bold; font-size:15px;">${formatCOP(item.price)}</td>
                        <td>
                            <span class="ticket-margin-badge">
                                + ${formatCOP(margin)} (${marginPct.toFixed(0)}%)
                            </span>
                        </td>
                        <td style="text-align:right;">
                            <button class="btn-text text-danger" onclick="window.removeFromTicket(${idx})" style="padding:4px 8px;" title="Eliminar del ticket">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
            document.getElementById('btn-process-ticket').disabled = false;
        }

        document.getElementById('pos-ticket-cost').innerText = formatCOP(sumCost);
        document.getElementById('pos-ticket-total').innerText = formatCOP(sumPrice);
    }

    window.removeFromTicket = (i) => { ticket.splice(i, 1); renderTicketUI(); };
    document.getElementById('pos-btn-clear').addEventListener('click', () => { ticket = []; renderTicketUI(); });

    document.getElementById('btn-process-ticket').addEventListener('click', async () => {
        let theTotal = 0;
        const btn = document.getElementById('btn-process-ticket');
        btn.innerHTML = "<i class='fa-solid fa-spinner fa-spin'></i> Facturando...";
        btn.disabled = true;

        try {
            for (const item of ticket) {
                theTotal += item.price;

                // Deduct from DB
                for (const ded of item.deductions) {
                    const localItem = rawMaterials.find(x => x.fbId === ded.fbId);
                    if (localItem) {
                        await updateDoc(doc(db, 'rawMaterials', localItem.fbId), {
                            stock: localItem.stock - ded.qty
                        });
                    }
                }
            }

            // Registrar Venta General
            const ticketCopy = [...ticket];
            await addDoc(collection(db, 'sales'), {
                ticketInfo: ticketCopy,
                total: theTotal,
                timestamp: new Date().toISOString(),
                seller: auth.currentUser ? auth.currentUser.email : 'Unknown'
            });

            ticket = [];
            renderTicketUI();

            // Abrir Comprobante Imprimible de Venta
            window.showTicketReceipt(ticketCopy, theTotal);

        } catch (err) {
            console.error(err);
            fireSwal({ icon: 'error', title: 'Error', text: 'Error al comunicarse con la Nube. La interfaz se pausará hasta recobrar internet.' });
        }
        btn.innerHTML = "<i class='fa-solid fa-cash-register'></i> Procesar y Descontar";
        btn.disabled = true;
    });

    /* =========================================
       Generador de Comprobante / Recibo de Venta
       ========================================= */
    const modalTicket = document.getElementById('modal-ticket-receipt');

    window.showTicketReceipt = (items, totalSum, customTimestamp = null, customSeller = null, customId = null) => {
        const ticketCode = customId ? 'SC-' + customId.substring(0, 6).toUpperCase() : 'SC-' + Math.floor(1000 + Math.random() * 9000);
        const dateStr = customTimestamp
            ? new Date(customTimestamp).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : new Date().toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const cashier = customSeller ? customSeller.split('@')[0] : (auth.currentUser ? auth.currentUser.email.split('@')[0] : 'Vendedor');

        document.getElementById('ticket-code-display').innerText = ticketCode;
        document.getElementById('ticket-date-display').innerText = `Fecha: ${dateStr}`;
        document.getElementById('ticket-cashier-display').innerText = cashier;
        document.getElementById('ticket-total-display').innerText = formatCOP(totalSum);

        const itemsContainer = document.getElementById('ticket-items-list');
        itemsContainer.innerHTML = "";

        items.forEach(it => {
            itemsContainer.innerHTML += `
                <div class="ticket-row" style="margin-bottom: 8px;">
                    <div>
                        <b style="color: #0f172a;">${it.desc}</b>
                        <p style="font-size: 11px; color: #64748b; margin: 0;">${it.conc || ''}</p>
                    </div>
                    <div style="font-weight: bold; color: #0f172a;">${formatCOP(it.price)}</div>
                </div>
            `;
        });

        if (modalTicket) modalTicket.classList.add('active');
    };

    window.viewHistoricalReceipt = (fbId) => {
        const sale = salesHistory.find(s => s.fbId === fbId);
        if (!sale) return;
        window.showTicketReceipt(sale.ticketInfo || [], sale.total || 0, sale.timestamp, sale.seller, sale.fbId);
    };

    document.querySelectorAll('.close-modal-ticket').forEach(btn => {
        btn.addEventListener('click', () => {
            if (modalTicket) modalTicket.classList.remove('active');
        });
    });

    window.printTicket = () => {
        const printContent = document.getElementById('printable-ticket').outerHTML;
        const win = window.open('', '_blank', 'width=450,height=600');
        win.document.write(`
            <html>
                <head>
                    <title>Recibo ScentCore</title>
                    <style>
                        body { font-family: sans-serif; padding: 20px; background: #fff; color: #000; }
                        .ticket-receipt-card { width: 100%; border: none; box-shadow: none; }
                        .ticket-header h2 { font-size: 20px; margin: 0; text-align: center; }
                        .ticket-header p { text-align: center; margin: 4px 0; }
                        .ticket-dotted-line { border-top: 1px dashed #000; margin: 10px 0; }
                        .ticket-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
                        .ticket-total { display: flex; justify-content: space-between; font-weight: bold; font-size: 16px; margin-top: 10px; }
                    </style>
                </head>
                <body onload="window.print(); window.close();">
                    ${printContent}
                </body>
            </html>
        `);
        win.document.close();
    };
    /* =========================================
       Smart Notifications & Mobile UX
       ========================================= */
    const notifBtn = document.getElementById('btn-notif-master');
    const notifPanel = document.getElementById('notif-panel');
    const mobileMenuBtn = document.getElementById('btn-mobile-menu');
    const sidebar = document.querySelector('.sidebar');
    const navOverlay = document.getElementById('nav-overlay');

    // Toggle Notifications
    if (notifBtn) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifPanel.classList.toggle('active');
        });
    }

    // Toggle Mobile Sidebar
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.add('active');
            navOverlay.style.display = 'block';
        });
    }

    if (navOverlay) {
        navOverlay.addEventListener('click', () => {
            sidebar.classList.remove('active');
            navOverlay.style.display = 'none';
        });
    }

    // Close sidebar on item click (mobile)
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            if (window.innerWidth <= 992) {
                sidebar.classList.remove('active');
                navOverlay.style.display = 'none';
            }
        });
    });

    // Close on escape or outside click
    document.addEventListener('click', (e) => {
        if (notifPanel && !notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
            notifPanel.classList.remove('active');
        }
    });

    function updateNotifications() {
        const container = document.getElementById('notif-list-container');
        const badge = document.getElementById('notif-badge');
        const statusText = document.getElementById('notif-status-text');

        const lowStock = rawMaterials.filter(r => (r.unit === 'ml' && r.stock <= 250) || (r.unit !== 'ml' && r.stock <= 20));

        container.innerHTML = "";
        if (lowStock.length === 0) {
            container.innerHTML = `<div style="text-align:center; padding:40px;" class="text-muted"><i class="fa-solid fa-circle-check" style="font-size:30px; display:block; margin-bottom:10px; color:var(--success);"></i> Todo al día en el Laboratorio</div>`;
            badge.style.display = 'none';
            statusText.innerText = "Todo al día";
            return;
        }

        badge.style.display = 'flex';
        badge.innerText = lowStock.length;
        statusText.innerText = `${lowStock.length} Alertas Críticas`;

        lowStock.forEach(item => {
            const isCritical = (item.unit === 'ml' && item.stock < 100) || (item.unit !== 'ml' && item.stock < 5);
            container.innerHTML += `
                <div class="notif-item ${isCritical ? 'danger' : 'warning'}">
                    <i class="fa-solid ${isCritical ? 'fa-fire-flame-curved' : 'fa-triangle-exclamation'}"></i>
                    <div class="notif-item-content">
                        <b>${item.name}</b>
                        <p>Quedan sólo ${Math.round(item.stock)} ${item.unit}. Se recomienda pedir reposición hoy.</p>
                    </div>
                </div>
            `;
        });
    }

    // Global contextual search handler
    const globalSearch = document.getElementById('global-search');
    if (globalSearch) {
        globalSearch.addEventListener('input', (e) => {
            const query = e.target.value;
            // Get active section target
            const activeNavItem = document.querySelector('.nav-item.active');
            if (!activeNavItem) return;
            const activeSection = activeNavItem.getAttribute('data-target');

            if (activeSection === 'raw-materials') {
                const rmSearch = document.getElementById('rm-search');
                if (rmSearch) {
                    rmSearch.value = query;
                    renderRM();
                }
            } else if (activeSection === 'catalog') {
                renderFormulas(query);
            } else if (activeSection === 'sales') {
                const posSearch = document.getElementById('pos-search-formula');
                if (posSearch) {
                    posSearch.value = query;
                }
                renderPOSFormulas(query);
            } else if (activeSection === 'history') {
                renderSalesHistory(query);
            } else if (activeSection === 'dashboard') {
                // Filter recent sales in dashboard table
                const recentTbody = document.getElementById('dashboard-recent-sales');
                if (recentTbody) {
                    const rows = recentTbody.getElementsByTagName('tr');
                    const lowerQuery = query.toLowerCase().trim();
                    for (let i = 0; i < rows.length; i++) {
                        const text = rows[i].textContent.toLowerCase();
                        if (text.includes(lowerQuery) || lowerQuery === "") {
                            rows[i].style.display = "";
                        } else {
                            rows[i].style.display = "none";
                        }
                    }
                }
            }
        });
    }

});

