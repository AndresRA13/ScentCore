import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  where,
  setDoc,
  getDoc,
  enableIndexedDbPersistence,
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// --- CONFIGURACIÓN DE FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyDhgIhAFx9YU7t_rufgQ9VB8eI8QKH14kI",
  authDomain: "zypno-app.firebaseapp.com",
  projectId: "zypno-app",
  storageBucket: "zypno-app.firebasestorage.app",
  messagingSenderId: "685078852738",
  appId: "1:685078852738:web:34392494af0768566a309b",
  measurementId: "G-6CRF0DFL7V",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const notesCollection = collection(db, "notes");
const googleProvider = new GoogleAuthProvider();

// --- PWA: PERSISTENCIA ---
enableIndexedDbPersistence(db).catch((err) => {
    if (err.code == 'failed-precondition') console.log("Persistencia fallida: múltiples pestañas");
});

// --- ESTADO ---
let currentUser = null;
let currentNoteId = null;
let allNotes = [];
let currentFilter = "all";
let isSignUpMode = false;
let securityMode = 'lock';
let targetSecurityNote = null;
let unsubscribeNotes = null;
let unlockedNotes = [];
let isEditingLocally = false;

// --- DOM ---
const notesListContainer = document.getElementById("notes-list-container");
const noteTitleInput = document.getElementById("note-title");
const noteBodyContent = document.getElementById("note-body");
const btnNewNote = document.getElementById("btn-new-note");
const btnDeleteNote = document.getElementById("btn-delete-note");
const btnRestoreNote = document.getElementById("btn-restore-note");
const btnArchiveNote = document.getElementById("btn-archive-note");
const btnPinNote = document.getElementById("btn-pin-note");
const btnFavToggle = document.getElementById("btn-fav-toggle");
const btnFavContainer = document.getElementById("btn-fav-container");
const searchInput = document.getElementById("search-input");
const noteDateDisplay = document.getElementById("note-date");
const editorView = document.getElementById("editor-view");
const btnBackMobile = document.getElementById("btn-back-mobile");
const countAllDisplay = document.getElementById("count-all");
const countFavDisplay = document.getElementById("count-fav");

const authModal = document.getElementById("auth-modal");
const authMainView = document.getElementById("auth-main-view");
const authResetView = document.getElementById("auth-reset-view");
const nameInputGroup = document.getElementById("name-input-group");
const authNameInput = document.getElementById("auth-name");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const btnAuthSubmit = document.getElementById("btn-auth-submit");
const authSubtitle = document.getElementById("auth-subtitle");
const authToggle = document.getElementById("auth-toggle");
const authTitle = document.getElementById("auth-title");
const btnGoogleAuth = document.getElementById("btn-google-auth");
const btnShowForgot = document.getElementById("btn-show-forgot");
const btnBackToLogin = document.getElementById("btn-back-to-login");
const btnResetSubmit = document.getElementById("btn-reset-submit");
const resetEmail = document.getElementById("reset-email");

const sidebarAvatar = document.querySelector(".avatar");
const sidebarName = document.getElementById("user-name");
const sidebarEmail = document.getElementById("user-email");
const userProfileBox = document.querySelector(".user-profile");
const settingsModal = document.getElementById("settings-modal");
const settingsNameInput = document.getElementById("settings-name");
const avatarUploadInput = document.getElementById("avatar-upload");
const settingsAvatar = document.getElementById("settings-avatar");
const btnSettingsSave = document.getElementById("btn-settings-save");
const btnSettingsClose = document.getElementById("btn-settings-close");
const btnLogout = document.getElementById("btn-logout");
const btnSettings = document.getElementById("btn-settings");
const btnThemeToggle = document.getElementById("btn-theme-toggle");
const btnThemeToggleMobile = document.getElementById("btn-theme-toggle-mobile");
const mobileAvatar = document.getElementById("mobile-avatar");

const newNoteModal = document.getElementById("new-note-modal");
const newNoteTitleInput = document.getElementById("new-note-title-input");
const btnConfirmNewNote = document.getElementById("btn-confirm-new-note");
const btnCloseNewNote = document.getElementById("btn-close-new-note");
const btnLockNote = document.getElementById("btn-lock-note");
const btnLockNoteTop = document.getElementById("btn-lock-note-top");

const securityModal = document.getElementById("security-modal");
const securityPinInput = document.getElementById("security-pin");
const btnSecuritySubmit = document.getElementById("btn-security-submit");
const btnSecurityCancel = document.getElementById("btn-security-cancel");
const securityTitle = document.getElementById("security-title");
const securityDesc = document.getElementById("security-desc");

const saveStatusEl = document.getElementById("save-status");
const noteTagsInput = document.getElementById("note-tags");
const noteEmojiInput = document.getElementById("note-emoji");
const btnExportNote = document.getElementById("btn-export-note");
const btnExportNoteTop = document.getElementById("btn-export-note-top");
const btnVoiceDictation = document.getElementById("btn-voice-dictation");

const btnHistoryNoteTop = document.getElementById("btn-history-note-top");
const historyModal = document.getElementById("history-modal");
const historyList = document.getElementById("history-list");
const btnCloseHistory = document.getElementById("btn-close-history");

const mobileOptionsModal = document.getElementById("mobile-options-modal");
const tagsModal = document.getElementById("tags-modal");
const mobileTagsList = document.getElementById("mobile-tags-list");
const btnMobileGoProfile = document.getElementById("btn-mobile-go-profile");
const btnMobileGoTags = document.getElementById("btn-mobile-go-tags");
const btnMobileCloseHub = document.getElementById("btn-mobile-close-hub");
const btnCloseTagsModal = document.getElementById("btn-close-tags-modal");

// --- EDITOR FORMATTING ---
const setupEditor = () => {
    document.querySelectorAll('.format-btn, .menu-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const command = btn.dataset.command;
            const value = btn.dataset.value || null;
            if (command) {
                // If it's a heading and already active, toggle to <p>
                if (command === 'formatBlock' && (value === 'h1' || value === 'h2')) {
                    const parent = window.getSelection().anchorNode.parentElement;
                    if (parent && parent.tagName.toLowerCase() === value) {
                        document.execCommand('formatBlock', false, 'p');
                    } else {
                        document.execCommand(command, false, value);
                    }
                } else {
                    document.execCommand(command, false, value);
                }
                noteBodyContent.focus();
                updateToolbarStates();
                debouncedSave();
            }
        });
    });

    // Font size cycling
    const btnFontCycle = document.getElementById('btn-font-cycle');
    if (btnFontCycle) {
        let currentSizeIdx = 0;
        const Sizes = ['3', '5', '7', '1']; // Normal, Grande, Extra Grande, Pequeño
        btnFontCycle.onclick = () => {
            currentSizeIdx = (currentSizeIdx + 1) % Sizes.length;
            document.execCommand('fontSize', false, Sizes[currentSizeIdx]);
            noteBodyContent.focus();
            debouncedSave();
        };
    }

    // Toggle formatting toolbar (FAB)
    const btnToggleToolbar = document.getElementById('btn-toggle-toolbar');
    const richTextToolbar = document.querySelector('.rich-text-toolbar');
    if (btnToggleToolbar && richTextToolbar) {
        btnToggleToolbar.onclick = () => {
            richTextToolbar.classList.toggle('active');
        };
    }

    // Floating selection toolbar
    const selectionToolbar = document.getElementById('selection-toolbar');
    document.addEventListener('selectionchange', () => {
        const selection = window.getSelection();
        if (selection.toString().length > 0 && noteBodyContent.contains(selection.anchorNode)) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            
            selectionToolbar.style.left = `${rect.left + (rect.width / 2) - (selectionToolbar.offsetWidth / 2)}px`;
            selectionToolbar.style.top = `${rect.top - selectionToolbar.offsetHeight - 10}px`;
            selectionToolbar.classList.add('active');
        } else {
            selectionToolbar.classList.remove('active');
        }
        updateToolbarStates();
    });
};

const updateToolbarStates = () => {
    document.querySelectorAll('.format-btn').forEach(btn => {
        const command = btn.dataset.command;
        const value = btn.dataset.value;
        if (command) {
            let active = false;
            try {
                if (command === 'formatBlock') {
                    active = document.queryCommandValue(command) === value;
                } else {
                    active = document.queryCommandState(command);
                }
            } catch(e) {}
            btn.classList.toggle('active', active);
        }
    });
};

setupEditor();

// --- OPTIMISTIC UI UPDATES ---
const updateActiveCardUI = () => {
    if (!currentNoteId) return;
    const activeCard = document.querySelector(`.note-card[data-id="${currentNoteId}"]`);
    if (activeCard) {
        const emoji = noteEmojiInput?.value || '';
        const title = noteTitleInput.value || "Sin título";
        const bodyContent = noteBodyContent.innerText.substring(0, 50);
        const color = document.getElementById("note-color")?.value || '#ff7a29';
        
        const h3 = activeCard.querySelector('h3');
        const p = activeCard.querySelector('p');
        if (h3) h3.innerText = (emoji ? emoji + ' ' : '') + title;
        if (p) p.innerText = bodyContent + (bodyContent.length >= 50 ? '...' : '');
        activeCard.style.borderLeft = `4px solid ${color}`;
    }
};

const setSaveStatus = (status) => {
    if (!saveStatusEl) return;
    if (status === 'saving') {
        saveStatusEl.innerText = '☁️ Guardando...';
        saveStatusEl.style.opacity = '0.5';
    } else {
        saveStatusEl.innerText = '☁️ Guardado';
        saveStatusEl.style.opacity = '1';
    }
};

const showThemeToast = (title, icon = 'success') => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    Swal.fire({
        title: title,
        icon: icon,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
        background: isDark ? '#111114' : '#ffffff',
        color: isDark ? '#ededed' : '#1e1e24'
    });
};

// --- VOICE DICTATION ---
if (btnVoiceDictation) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.onstart = () => {
            btnVoiceDictation.classList.add('active-dictation');
            Swal.fire({ title: 'Escuchando...', icon: 'info', toast: true, position: 'top', showConfirmButton: false, timer: 2000 }); 
        };
        recognition.onend = () => {
            btnVoiceDictation.classList.remove('active-dictation');
        };
        btnVoiceDictation.onclick = () => { recognition.start(); };
        recognition.onresult = (e) => { 
            const transcript = e.results[0][0].transcript;
            document.execCommand('insertText', false, (noteBodyContent.innerText ? ' ' : '') + transcript);
            updateActiveCardUI();
            debouncedSave(); 
        };
    } else { btnVoiceDictation.style.display = 'none'; }
}

// --- AUTH ---
if (authToggle) {
    authToggle.onclick = () => {
        isSignUpMode = !isSignUpMode;
        if (isSignUpMode) {
            authTitle.innerText = "Crear nueva cuenta";
            authToggle.innerText = "Iniciar sesión";
            authSubtitle.innerHTML = `¿Ya tienes cuenta? <span id="auth-toggle" style="color: var(--accent); cursor: pointer; font-weight: 500;">Iniciar sesión</span>`;
            nameInputGroup.style.display = "flex";
            btnAuthSubmit.innerText = "Registrarse";
        } else {
            authTitle.innerText = "Bienvenido de nuevo";
            authToggle.innerText = "Crear cuenta";
            authSubtitle.innerHTML = `¿No tienes cuenta? <span id="auth-toggle" style="color: var(--accent); cursor: pointer; font-weight: 500;">Crear cuenta</span>`;
            nameInputGroup.style.display = "none";
            btnAuthSubmit.innerText = "Iniciar sesión";
        }
        document.getElementById("auth-toggle").onclick = authToggle.onclick;
    };
}

if (btnAuthSubmit) {
    btnAuthSubmit.onclick = async () => {
        const email = authEmailInput.value.trim();
        const password = authPasswordInput.value.trim();
        if(!email || !password) return showThemeToast("Completa los campos", "warning");
        
        try {
            if (isSignUpMode) {
                const name = authNameInput.value.trim();
                if(!name) return showThemeToast("Ingresa tu nombre", "warning");
                const cred = await createUserWithEmailAndPassword(auth, email, password);
                await updateProfile(cred.user, { displayName: name });
                await syncUserData(cred.user, { displayName: name });
                showThemeToast("Cuenta creada con éxito");
            } else {
                await signInWithEmailAndPassword(auth, email, password);
                showThemeToast("Sesión iniciada");
            }
        } catch(error) {
            showThemeToast(error.message, "error");
        }
    };
}

if (btnGoogleAuth) {
    btnGoogleAuth.onclick = async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            await syncUserData(result.user, { displayName: result.user.displayName, photoURL: result.user.photoURL });
            showThemeToast("Inicio con Google exitoso");
        } catch (error) {
            showThemeToast(error.message, "error");
        }
    };
}

if (btnShowForgot) btnShowForgot.onclick = () => { authMainView.style.display = "none"; authResetView.style.display = "block"; };
if (btnBackToLogin) btnBackToLogin.onclick = () => { authResetView.style.display = "none"; authMainView.style.display = "block"; };
if (btnResetSubmit) {
    btnResetSubmit.onclick = async () => {
        const email = resetEmail.value.trim();
        if(!email) return showThemeToast("Ingresa un correo", "warning");
        try {
            await sendPasswordResetEmail(auth, email);
            showThemeToast("Enlace enviado a tu correo");
            authResetView.style.display = "none"; authMainView.style.display = "block";
        } catch(error) { showThemeToast(error.message, "error"); }
    };
}

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user; authModal.style.display = "none";
    const data = await syncUserData(user); currentUser = { ...user, ...data };
    sidebarName.innerText = data.displayName; sidebarEmail.innerText = data.email;
    sidebarAvatar.src = data.photoURL; if(mobileAvatar) mobileAvatar.src = data.photoURL;
    startNotesListener();
  } else { currentUser = null; authModal.style.display = "flex"; }
});

const syncUserData = async (user, extra = {}) => {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  const exist = snap.exists() ? snap.data() : {};
  const userData = { uid: user.uid, email: user.email, displayName: extra.displayName || user.displayName || exist.displayName || "User", photoURL: extra.photoURL || user.photoURL || exist.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`, updatedAt: serverTimestamp() };
  await setDoc(ref, userData, { merge: true });
  return userData;
};

// --- NOTES LISTENER ---
const startNotesListener = () => {
  if (unsubscribeNotes) unsubscribeNotes();
  const q = query(notesCollection, where("userId", "==", currentUser.uid), orderBy("createdAt", "desc"));
  unsubscribeNotes = onSnapshot(q, (snapshot) => {
    allNotes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    applyFilters(); updateCounts(); updateTagsList();
    if (currentNoteId && !isEditingLocally) {
        const remote = allNotes.find(n => n.id === currentNoteId);
        if (remote) {
            updateActionButtonsUI(remote);
            const color = remote.color || '#ff7a29';
            const input = document.getElementById("note-color");
            const tagIcon = document.querySelector('.fa-tags');
            if (input) { 
                input.value = color.toLowerCase(); 
                input.parentElement.style.borderColor = color; 
                if (tagIcon) tagIcon.style.color = color;
                if (noteTagsInput) noteTagsInput.style.color = color;
            }
            if (document.activeElement !== noteBodyContent && document.activeElement !== noteTitleInput) {
                noteTitleInput.value = remote.title || ""; noteBodyContent.innerHTML = remote.body || "";
            }
        }
    }
  });
};

const selectNote = (note) => {
  if (note.isLocked) { showSecurityModal('unlock', note); return; }
  currentNoteId = note.id; 
  noteTitleInput.value = note.title || ""; 
  noteBodyContent.innerHTML = note.body || "";
  
  updateActionButtonsUI(note);
  
  const color = note.color || '#ff7a29';
  const input = document.getElementById("note-color");
  const tagIcon = document.querySelector('.fa-tags');
  
  if (input) { 
    input.value = color.toLowerCase(); 
    input.parentElement.style.borderColor = color; 
    if (tagIcon) tagIcon.style.color = color;
    if (noteTagsInput) noteTagsInput.style.color = color;
  }
  
  noteDateDisplay.innerText = (note.createdAt && typeof note.createdAt.toDate === 'function') ? new Date(note.createdAt.toDate()).toLocaleDateString() : "Reciente";
  if (noteTagsInput) noteTagsInput.value = Array.isArray(note.tags) ? note.tags.join(', ') : '';
  if (noteEmojiInput) noteEmojiInput.value = note.emoji || '';
  document.querySelectorAll(".note-card").forEach(c => c.classList.toggle("active", c.dataset.id === note.id));
  editorView.classList.add("active");
};

const updateActionButtonsUI = (note) => {
    const isDeleted = !!note.isDeleted;
    
    // Default buttons to show/hide
    const standardButtons = [btnPinNote, btnArchiveNote, btnFavContainer, btnLockNote, btnLockNoteTop, btnHistoryNoteTop, btnExportNoteTop, btnVoiceDictation];
    standardButtons.forEach(btn => { if (btn) btn.style.display = isDeleted ? 'none' : 'flex'; });
    
    // Restore button should only show in trash
    if (btnRestoreNote) btnRestoreNote.style.display = isDeleted ? 'flex' : 'none';

    if (!isDeleted) {
        if (btnPinNote) btnPinNote.classList.toggle('active', !!note.isPinned);
        if (btnArchiveNote) btnArchiveNote.classList.toggle('active', !!note.isArchived);
        
        // Update Fav button
        if (btnFavToggle) {
            if (note.isFavorite) {
                btnFavToggle.className = 'fa-solid fa-heart';
                btnFavToggle.style.color = '#ff4757';
                btnFavToggle.parentElement.classList.add('active');
            } else {
                btnFavToggle.className = 'fa-regular fa-heart';
                btnFavToggle.style.color = '';
                btnFavToggle.parentElement.classList.remove('active');
            }
        }
        
        // Update lock icons
        const lockIcons = [btnLockNote, btnLockNoteTop];
        lockIcons.forEach(btn => {
            if (!btn) return;
            const icon = btn.querySelector('i');
            if (icon) icon.className = note.isLocked ? 'fa-solid fa-lock' : 'fa-solid fa-lock-open';
            btn.classList.toggle('active', !!note.isLocked);
        });
    }
};

const saveNote = async () => {
  if (!currentNoteId) return;
  setSaveStatus('saving');
  const note = allNotes.find(n => n.id === currentNoteId);
  const newBody = noteBodyContent.innerHTML;
  const updateData = { title: noteTitleInput.value, body: newBody, color: document.getElementById("note-color")?.value || '#ffffff', tags: noteTagsInput ? noteTagsInput.value.split(',').map(t => t.trim()).filter(Boolean) : [], emoji: noteEmojiInput ? noteEmojiInput.value : '', updatedAt: serverTimestamp() };

  const now = Date.now();
  let history = note.history || [];
  const lastVer = history[history.length - 1];
  if (!lastVer || Math.abs(newBody.length - (lastVer.body?.length || 0)) > 100 || (now - (note.updatedAt?.toDate ? note.updatedAt.toDate().getTime() : 0)) > 300000) {
      if (!lastVer || newBody !== lastVer.body) { history.push({ title: updateData.title, body: newBody, savedAt: now }); if (history.length > 20) history.shift(); updateData.history = history; }
  }
  await updateDoc(doc(db, "notes", currentNoteId), updateData);
  setSaveStatus('saved');
};

let saveTimeout;
const debouncedSave = () => { isEditingLocally = true; clearTimeout(saveTimeout); saveTimeout = setTimeout(() => { if (currentNoteId) saveNote().then(() => isEditingLocally = false); }, 1000); };

noteTitleInput.oninput = noteBodyContent.oninput = () => { updateActiveCardUI(); debouncedSave(); };
if (noteTagsInput) noteTagsInput.oninput = () => { updateActiveCardUI(); debouncedSave(); };
document.getElementById("note-color")?.addEventListener("input", (e) => {
    const color = e.target.value;
    const tagIcon = document.querySelector('.fa-tags');
    if (e.target.parentElement) e.target.parentElement.style.borderColor = color;
    if (tagIcon) tagIcon.style.color = color;
    if (noteTagsInput) noteTagsInput.style.color = color;
    updateActiveCardUI();
    debouncedSave();
});

// --- ACTIONS ---
btnFavContainer.onclick = async () => { 
    if(!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    const newState = !note.isFavorite;
    await updateDoc(doc(db, "notes", currentNoteId), { isFavorite: newState });
    showThemeToast(newState ? 'Agregado a favoritos ❤️' : 'Quitado de favoritos', 'success');
};

btnPinNote.onclick = async () => { 
    if(!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    const newState = !note.isPinned;
    await updateDoc(doc(db, "notes", currentNoteId), { isPinned: newState });
    showThemeToast(newState ? 'Nota fijada 📌' : 'Nota desfijada', 'info');
};

btnArchiveNote.onclick = async () => { 
    if(!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    const newState = !note.isArchived;
    await updateDoc(doc(db, "notes", currentNoteId), { isArchived: newState, isDeleted: false });
    showThemeToast(newState ? 'Nota archivada 📦' : 'Nota restaurada 📥', newState ? 'success' : 'info');
    if (newState) { 
        editorView.classList.remove("active"); 
    }
};

btnDeleteNote.onclick = async () => {
    if(!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    
    if (note.isDeleted) {
        const result = await Swal.fire({
            title: '¿Borrar para siempre?',
            text: "Esta acción no se puede deshacer.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, borrar',
            cancelButtonText: 'Cancelar',
            background: isDark ? '#111114' : '#ffffff',
            color: isDark ? '#ededed' : '#1e1e24'
        });
        if (result.isConfirmed) {
            await deleteDoc(doc(db, "notes", currentNoteId));
            showThemeToast('Nota eliminada permanentemente', 'error');
            currentNoteId = null; 
            editorView.classList.remove("active");
        }
    } else {
        const result = await Swal.fire({
            title: '¿Mover a la papelera?',
            text: "Puedes restaurarla después si cambias de opinión.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            background: isDark ? '#111114' : '#ffffff',
            color: isDark ? '#ededed' : '#1e1e24'
        });
        if (result.isConfirmed) {
            await updateDoc(doc(db, "notes", currentNoteId), { isDeleted: true });
            showThemeToast('Enviado a la papelera 🗑️', 'warning');
            currentNoteId = null; 
            editorView.classList.remove("active");
        }
    }
};

btnRestoreNote.onclick = async () => {
    if(!currentNoteId) return;
    await updateDoc(doc(db, "notes", currentNoteId), { isDeleted: false });
    showThemeToast('Nota restaurada con éxito 📥');
    // We stay in the note or go back? Usually we go back if we are viewing the trash filter
    if (currentFilter === 'deleted') {
        currentNoteId = null;
        editorView.classList.remove("active");
    }
};

// --- LOCK & EXPORT ---
function showSecurityModal(m, n) { 
    securityMode = m; 
    targetSecurityNote = n; 
    securityModal.style.display = "flex"; 
    securityPinInput.value = ""; 
    securityTitle.innerText = m === 'lock' ? "Proteger Nota" : "Nota Bloqueada";
    securityDesc.innerText = m === 'lock' ? "Ingresa un PIN de 4 dígitos para proteger esta nota" : "Ingresa tu PIN de 4 dígitos para ver el contenido";
    setTimeout(() => securityPinInput.focus(), 150);

    // Attach handlers here so they always have fresh closure reference
    btnSecurityCancel.onclick = () => { securityModal.style.display = "none"; };
    btnSecuritySubmit.onclick = async () => {
        const pin = securityPinInput.value.trim();
        if (pin.length !== 4) {
            showThemeToast('El PIN debe tener 4 dígitos', 'error');
            securityPinInput.focus();
            return;
        }
        if (m === 'lock') { 
            await updateDoc(doc(db, "notes", n.id), { isLocked: true, pin: pin }); 
            // Do NOT add to unlockedNotes so next open always asks for PIN
            showThemeToast('Nota protegida con éxito 🔒');
        } else { 
            if (pin === n.pin) { 
                // Load note directly without caching in unlockedNotes
                currentNoteId = n.id;
                noteTitleInput.value = n.title || "";
                noteBodyContent.innerHTML = n.body || "";
                updateActionButtonsUI(n);
                const color = n.color || '#ff7a29';
                const input = document.getElementById("note-color");
                const tagIcon = document.querySelector('.fa-tags');
                if (input) { input.value = color.toLowerCase(); input.parentElement.style.borderColor = color; if(tagIcon) tagIcon.style.color = color; if(noteTagsInput) noteTagsInput.style.color = color; }
                noteDateDisplay.innerText = (n.createdAt && typeof n.createdAt.toDate === 'function') ? new Date(n.createdAt.toDate()).toLocaleDateString() : "Reciente";
                if (noteTagsInput) noteTagsInput.value = Array.isArray(n.tags) ? n.tags.join(', ') : '';
                if (noteEmojiInput) noteEmojiInput.value = n.emoji || '';
                document.querySelectorAll(".note-card").forEach(c => c.classList.toggle("active", c.dataset.id === n.id));
                editorView.classList.add("active");
                securityModal.style.display = "none";
                showThemeToast('Acceso concedido 🔓');
                return;
            } else {
                showThemeToast('PIN incorrecto ❌', 'error');
                securityPinInput.value = "";
                securityPinInput.focus();
                return;
            }
        }
        securityModal.style.display = "none";
    };
}

const toggleLock = async () => { 
    if(!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    if (note.isLocked) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const result = await Swal.fire({
            title: '¿Quitar candado?',
            text: "Cualquiera podrá ver esta nota.",
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Quitar PIN',
            background: isDark ? '#111114' : '#ffffff',
            color: isDark ? '#ededed' : '#1e1e24'
        });
        if (result.isConfirmed) {
            await updateDoc(doc(db, "notes", currentNoteId), { isLocked: false, pin: "" });
            showThemeToast('Seguridad removida', 'info');
        }
    } else {
        showSecurityModal('lock', note); 
    }
};
if (btnLockNote) btnLockNote.onclick = toggleLock;
if (btnLockNoteTop) btnLockNoteTop.onclick = toggleLock;

const exportNote = () => {
    if (!currentNoteId) return;
    const note = allNotes.find(n => n.id === currentNoteId);
    const text = `${note.title}\n\n${noteBodyContent.innerText}`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title || 'nota'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
};
if (btnExportNote) btnExportNote.onclick = exportNote;
if (btnExportNoteTop) btnExportNoteTop.onclick = exportNote;

// --- PROFILE & SETTINGS ---
const openSettings = () => { settingsModal.style.display = "flex"; settingsNameInput.value = sidebarName.innerText; settingsAvatar.src = sidebarAvatar.src; };
userProfileBox.onclick = openSettings;
if (btnSettings) btnSettings.onclick = openSettings;
btnSettingsClose.onclick = () => settingsModal.style.display = "none";
btnLogout.onclick = () => signOut(auth).then(() => location.reload());
btnSettingsSave.onclick = async () => { const n = settingsNameInput.value.trim(); if(n) { await updateProfile(auth.currentUser, { displayName: n }); await syncUserData(auth.currentUser, { displayName: n }); settingsModal.style.display = "none"; }};
avatarUploadInput.onchange = (e) => { const f = e.target.files[0]; if(f && f.size < 800000) { const r = new FileReader(); r.onload = async (ev) => { await syncUserData(currentUser, { photoURL: ev.target.result }); sidebarAvatar.src = ev.target.result; settingsAvatar.src = ev.target.result; }; r.readAsDataURL(f); }};

// --- NAVIGATION & FILTERS ---
document.querySelectorAll('.nav-link, .mobile-nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const filter = link.dataset.filter;
        if (!filter) return;
        currentFilter = filter;
        
        // Update active class
        document.querySelectorAll('.nav-link, .mobile-nav-item').forEach(l => l.classList.toggle('active', l.dataset.filter === filter));
        
        // Update title
        const titleMap = { all: "Todas las notas", favorites: "Favoritos", archived: "Archivo", deleted: "Papelera" };
        const filterTitle = document.getElementById('filter-title');
        if (filterTitle) filterTitle.innerText = titleMap[filter] || filter;
        
        applyFilters();
        editorView.classList.remove("active");
    });
});

// Mobile Options & Avatar
if(mobileAvatar) mobileAvatar.onclick = () => { mobileOptionsModal.style.display = "flex"; };
if(btnMobileGoProfile) btnMobileGoProfile.onclick = () => { mobileOptionsModal.style.display = "none"; openSettings(); };
if(btnMobileGoTags) btnMobileGoTags.onclick = () => { mobileOptionsModal.style.display = "none"; tagsModal.style.display = "flex"; };
if(btnMobileCloseHub) btnMobileCloseHub.onclick = () => { mobileOptionsModal.style.display = "none"; };
if(btnCloseTagsModal) btnCloseTagsModal.onclick = () => { tagsModal.style.display = "none"; };


// --- FILTERS & COUNTS ---
const applyFilters = () => {
    let notes = allNotes;
    if (currentFilter.startsWith("tag:")) {
        const tag = currentFilter.replace("tag:", "");
        notes = notes.filter(n => Array.isArray(n.tags) && n.tags.includes(tag) && !n.isDeleted);
    } else if (currentFilter === "favorites") {
        notes = notes.filter(n => n.isFavorite && !n.isDeleted);
    } else if (currentFilter === "archived") {
        notes = notes.filter(n => n.isArchived && !n.isDeleted);
    } else if (currentFilter === "deleted") {
        notes = notes.filter(n => n.isDeleted);
    } else {
        notes = notes.filter(n => !n.isArchived && !n.isDeleted);
    }
    renderNotes(notes);
};

const renderNotes = (notes) => {
    notesListContainer.innerHTML = notes.length ? "" : '<div class="empty-state"><h3>Vacío</h3></div>';
    notes.sort((a,b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)).forEach(note => {
        const card = document.createElement("div"); 
        card.className = `note-card ${currentNoteId === note.id ? 'active' : ''}`;
        card.dataset.id = note.id;
        const bodyText = (note.body || '').replace(/<[^>]*>/g, '').substring(0, 50);
        const badges = `
            ${note.isPinned ? '<span class="card-badge" title="Fijada"><i class="fa-solid fa-thumbtack"></i></span>' : ''}
            ${note.isLocked ? '<span class="card-badge" title="Bloqueada"><i class="fa-solid fa-lock"></i></span>' : ''}
            ${note.isFavorite ? '<span class="card-badge fav" title="Favorita"><i class="fa-solid fa-heart"></i></span>' : ''}
        `;
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <h3 style="flex:1;">${(note.emoji ? note.emoji + ' ' : '') + (note.title || "Sin título")}</h3>
                <div style="display:flex; gap:4px; flex-shrink:0; margin-left:8px;">${badges}</div>
            </div>
            <p>${note.isLocked ? '<i class="fa-solid fa-lock" style="opacity:0.4;"></i> Contenido protegido' : bodyText + (bodyText.length >= 50 ? '...' : '')}</p>
        `;
        card.onclick = () => selectNote(note);
        if (note.color) card.style.borderLeft = `4px solid ${note.color}`;
        notesListContainer.appendChild(card);
    });
};

const updateCounts = () => {
    countAllDisplay.innerText = allNotes.filter(n => !n.isArchived && !n.isDeleted).length;
    countFavDisplay.innerText = allNotes.filter(n => n.isFavorite && !n.isDeleted).length;
};

const updateTagsList = () => {
    const tags = new Set();
    allNotes.forEach(n => { if (Array.isArray(n.tags)) n.tags.forEach(t => tags.add(t)); });
    
    const containers = [document.getElementById("tags-list-container"), document.getElementById("mobile-tags-list")];
    containers.forEach(container => {
        if (!container) return;
        container.innerHTML = "";
        if (tags.size === 0) { container.innerHTML = '<div style="padding:10px; font-size:0.8rem; color:var(--text-secondary);">No hay etiquetas.</div>'; return; }
        
        tags.forEach(tag => {
            const el = document.createElement("a");
            el.href = "#";
            el.className = "nav-link tag-link";
            el.innerHTML = `<div class="nav-link-content"><i class="fa-solid fa-tag"></i><span>${tag}</span></div>`;
            el.onclick = (e) => {
                e.preventDefault();
                currentFilter = "tag:" + tag;
                applyFilters();
                tagsModal.style.display = "none"; 
                editorView.classList.remove("active");
            };
            container.appendChild(el);
        });
    });
};


// --- MODALS ---
const openNewNoteModal = () => { newNoteModal.style.display = "flex"; newNoteTitleInput.value = ""; newNoteTitleInput.focus(); };
btnNewNote.onclick = openNewNoteModal;
const btnNewNoteMobile = document.getElementById("btn-new-note-mobile");
if (btnNewNoteMobile) btnNewNoteMobile.onclick = openNewNoteModal;

btnConfirmNewNote.onclick = async () => { 
    const t = newNoteTitleInput.value || "Nota nueva"; 
    const color = "#ff7a29"; // Default accent
    await addDoc(notesCollection, { 
        userId: currentUser.uid, 
        title: t, 
        body: "", 
        tags: [], 
        emoji: "", 
        color: color, 
        isFavorite: false, 
        isArchived: false, 
        isDeleted: false, 
        isPinned: false, 
        isLocked: false, 
        pin: "", 
        createdAt: serverTimestamp(), 
        updatedAt: serverTimestamp(), 
        history: [] 
    }); 
    newNoteModal.style.display = "none"; 
};
btnCloseNewNote.onclick = () => newNoteModal.style.display = "none";
btnBackMobile.onclick = () => { editorView.classList.remove("active"); isEditingLocally = false; };

// --- EXTRA TOOLS ---
btnThemeToggle.onclick = () => { const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', t); localStorage.setItem('zypno-theme', t); };
if (btnThemeToggleMobile) { btnThemeToggleMobile.onclick = btnThemeToggle.onclick; }
document.documentElement.setAttribute('data-theme', localStorage.getItem('zypno-theme') || 'dark');

const commonEmojis = ['✨','🧠','💡','🔥','🚀','✅','❌','⚠️','📚','📝','🎯','🎨','🎵','🏠','✈️','⭐','❤️','💼'];
const emojiPicker = document.getElementById("emoji-picker");
if (emojiPicker && noteEmojiInput) {
    commonEmojis.forEach(e => { const s = document.createElement("span"); s.innerText = e; s.onclick = () => { noteEmojiInput.value = e; emojiPicker.style.display = "none"; updateActiveCardUI(); debouncedSave(); }; emojiPicker.appendChild(s); });
    noteEmojiInput.onclick = (e) => { e.stopPropagation(); emojiPicker.style.display = emojiPicker.style.display === "none" ? "grid" : "none"; };
}

// --- HISTORY ---

btnHistoryNoteTop.onclick = () => {
    const note = allNotes.find(n => n.id === currentNoteId);
    historyList.innerHTML = (note.history || []).reverse().map((v, i) => `<div class="history-item" style="padding:10px; display:flex; justify-content:space-between;"><span>${new Date(v.savedAt).toLocaleString()}</span><button onclick="window.restoreVersion(${note.history.length-1-i})">Restaurar</button></div>`).join("");
    historyModal.style.display = "flex";
};
window.restoreVersion = async (idx) => { const n = allNotes.find(n => n.id === currentNoteId); const v = n.history[idx]; noteTitleInput.value = v.title; noteBodyContent.innerHTML = v.body; await saveNote(); historyModal.style.display = "none"; };
btnCloseHistory.onclick = () => historyModal.style.display = "none";
btnCloseHistory.onclick = () => historyModal.style.display = "none";
