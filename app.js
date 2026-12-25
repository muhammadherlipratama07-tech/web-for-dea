(() => {
  'use strict';

  const ACCOUNT_KEY = 'nada-untukmu-account';
  const SESSION_KEY = 'nada-untukmu-session';
  const BUNDLED_PHOTOS = [
    'WhatsApp Image 2026-12-25 at 10.21.37 AM (1).jpeg',
    'WhatsApp Image 2026-12-25 at 10.21.37 AM (2).jpeg',
    'WhatsApp Image 2026-12-25 at 10.21.37 AM.jpeg',
    'WhatsApp Image 2026-12-25 at 9.58.20 AM (1).jpeg',
    'WhatsApp Image 2026-12-25 at 9.58.20 AM (2).jpeg',
    'WhatsApp Image 2026-12-25 at 9.58.20 AM.jpeg'
  ];

  const page = document.body.dataset.page;
  const embedded = new URLSearchParams(window.location.search).get('embed') === '1';
  if (!embedded && (page === 'home' || page === 'gallery')) {
    initializePersistentShell();
    return;
  }
  const readSession = () => {
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch (error) {
      return null;
    }
  };

  if (page !== 'auth' && !readSession()) {
    window.location.replace('register.html');
    return;
  }

  if (page === 'auth') initializeAuth();
  if (page === 'home') initializeHome();
  if (page === 'gallery') initializeGallery();
  initializeSharedControls();

  function initializeAuth() {
    if (readSession()) {
      window.location.replace('utama.html');
      return;
    }

    const form = document.getElementById('auth-form');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const passwordToggle = document.getElementById('password-toggle');
    const title = document.getElementById('auth-title');
    const eyebrow = document.getElementById('auth-eyebrow');
    const description = document.getElementById('auth-description');
    const submit = document.getElementById('auth-submit');
    const message = document.getElementById('form-message');
    const switchText = document.getElementById('auth-switch');
    const switchButton = document.getElementById('switch-mode');
    const resetButton = document.getElementById('reset-account');
    let mode = getAccount() ? 'login' : 'register';

    passwordToggle.addEventListener('click', () => {
      const visible = passwordInput.type === 'password';
      passwordInput.type = visible ? 'text' : 'password';
      passwordToggle.setAttribute('aria-pressed', String(visible));
      passwordToggle.setAttribute('aria-label', visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      passwordToggle.querySelector('.eye-open').hidden = visible;
      passwordToggle.querySelector('.eye-closed').hidden = !visible;
    });

    function updateMode() {
      const registering = mode === 'register';
      title.textContent = registering ? 'Buat akunmu' : 'Senang bertemu lagi';
      eyebrow.textContent = registering ? 'SELAMAT DATANG' : 'LANJUTKAN PERAYAAN';
      description.textContent = registering ? 'Daftar dulu untuk membuka kejutan kecil ini.' : 'Masuk dengan akun yang sudah kamu buat.';
      submit.innerHTML = registering ? 'Buat akun <span aria-hidden="true">→</span>' : 'Masuk <span aria-hidden="true">→</span>';
      passwordInput.autocomplete = registering ? 'new-password' : 'current-password';
      passwordInput.placeholder = registering ? 'Minimal 6 karakter' : 'Masukkan kata sandi';
      switchText.firstChild.textContent = registering ? 'Sudah punya akun? ' : 'Belum punya akun? ';
      switchButton.textContent = registering ? 'Masuk di sini' : 'Daftar di sini';
      resetButton.hidden = registering;
      message.textContent = '';
      message.classList.remove('success');
    }

    switchButton.addEventListener('click', () => {
      mode = mode === 'register' ? 'login' : 'register';
      updateMode();
    });

    resetButton.addEventListener('click', () => {
      if (!window.confirm('Akun yang tersimpan di browser ini akan dihapus. Kamu bisa membuat akun baru setelahnya. Foto galeri tidak akan terpengaruh.')) return;
      try {
        localStorage.removeItem(ACCOUNT_KEY);
        usernameInput.value = '';
        passwordInput.value = '';
        mode = 'register';
        updateMode();
        message.textContent = 'Akun lama dihapus. Silakan daftar dengan nama akun dan kata sandi yang diinginkan.';
        message.classList.add('success');
      } catch (error) {
        message.textContent = error instanceof Error ? error.message : 'Akun tidak dapat diatur ulang di browser ini.';
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      message.classList.remove('success');
      const username = usernameInput.value.trim();
      const normalizedUsername = username.toLowerCase();
      const password = passwordInput.value;

      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(username)) {
        message.textContent = 'Nama akun harus 3–24 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.';
        return;
      }
      if (password.length < 6) {
        message.textContent = 'Kata sandi harus terdiri dari minimal 6 karakter.';
        return;
      }

      try {
        const account = getAccount();
        if (mode === 'register') {
          if (account) {
            message.textContent = 'Akun sudah terdaftar di browser ini. Silakan masuk.';
            mode = 'login';
            updateMode();
            return;
          }
          const passwordHash = await hashPassword(password);
          localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ username, normalizedUsername, passwordHash }));
          mode = 'login';
          updateMode();
          message.textContent = 'Akun berhasil dibuat. Silakan masuk dengan kata sandimu.';
          message.classList.add('success');
          passwordInput.value = '';
          return;
        }

        if (!account) {
          message.textContent = 'Akun tidak ditemukan di browser ini. Silakan daftar terlebih dahulu.';
          return;
        }
        const storedUsername = typeof account.username === 'string' ? account.username.trim() : '';
        const storedNormalizedUsername = typeof account.normalizedUsername === 'string'
          ? account.normalizedUsername.trim().toLowerCase()
          : storedUsername.toLowerCase();
        if (storedNormalizedUsername !== normalizedUsername) {
          message.textContent = storedUsername
            ? `Nama akun yang tersimpan di browser ini adalah "${storedUsername}". Gunakan nama itu atau atur ulang akun.`
            : 'Nama akun tidak cocok dengan akun yang tersimpan. Atur ulang akun untuk mendaftar kembali.';
          return;
        }
        if (account.passwordHash !== await hashPassword(password)) {
          message.textContent = 'Kata sandi belum cocok. Coba lagi.';
          return;
        }
        sessionStorage.setItem(SESSION_KEY, account.username);
        window.location.assign('utama.html');
      } catch (error) {
        message.textContent = error instanceof Error ? error.message : 'Akun tidak dapat disimpan di browser ini.';
      }
    });

    updateMode();
  }

  function getAccount() {
    try {
      const stored = localStorage.getItem(ACCOUNT_KEY);
      const account = stored ? JSON.parse(stored) : null;
      if (!account || typeof account !== 'object') return account;

      const currentUsername = typeof account.normalizedUsername === 'string'
        ? account.normalizedUsername
        : account.username;
      if (typeof currentUsername === 'string' && currentUsername.trim().toLowerCase() === 'herli') {
        const updatedAccount = { ...account, username: 'dea', normalizedUsername: 'dea' };
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(updatedAccount));
        return updatedAccount;
      }

      return account;
    } catch (error) {
      throw new Error('Data akun tidak dapat dibaca. Pastikan penyimpanan browser diizinkan.');
    }
  }

  async function hashPassword(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Browser ini belum mendukung penyimpanan kata sandi yang aman. Coba buka situs lewat localhost atau browser terbaru.');
    }
    const encoded = new TextEncoder().encode(password);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function initializeSharedControls() {
    document.querySelectorAll('[data-logout]').forEach((button) => {
      button.addEventListener('click', () => {
        if (embedded) {
          window.parent.postMessage({ type: 'nada-navigate', target: 'register.html' }, '*');
          return;
        }
        sessionStorage.removeItem(SESSION_KEY);
        window.location.assign('register.html');
      });
    });
    document.querySelectorAll('[data-music-toggle]').forEach((button) => {
      button.addEventListener('click', () => toggleMusic(button));
    });
    if (embedded) {
      document.querySelectorAll('a[href]').forEach((link) => {
        const href = link.getAttribute('href');
        if (href && (href.includes('utama.html') || href.includes('halaman%20kedua.html') || href.includes('halaman kedua.html'))) {
          link.addEventListener('click', (event) => {
            event.preventDefault();
            window.parent.postMessage({
              type: 'nada-navigate',
              target: href.includes('utama.html') ? 'utama.html' : 'halaman%20kedua.html'
            }, '*');
          });
        }
      });
    }
  }

  function initializeHome() {
    const username = readSession();
    const welcomeName = document.getElementById('welcome-name');
    if (username && welcomeName) welcomeName.textContent = username;

    const cards = Array.from(document.querySelectorAll('[data-slide]'));
    const dots = document.getElementById('carousel-dots');
    const track = document.getElementById('greeting-track');
    let activeIndex = 0;
    let startX = null;
    let startY = null;

    cards.forEach((_, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot';
      dot.setAttribute('aria-label', `Tampilkan kartu ${index + 1}`);
      dot.setAttribute('aria-current', index === activeIndex ? 'true' : 'false');
      dot.addEventListener('click', () => showCard(index));
      dots.appendChild(dot);
    });

    function showCard(index) {
      activeIndex = (index + cards.length) % cards.length;
      cards.forEach((card, cardIndex) => {
        const isActive = cardIndex === activeIndex;
        card.classList.toggle('is-active', isActive);
        card.setAttribute('aria-hidden', String(!isActive));
        dots.children[cardIndex].setAttribute('aria-current', String(isActive));
      });
    }

    document.querySelector('[data-slide-prev]').addEventListener('click', () => showCard(activeIndex - 1));
    document.querySelector('[data-slide-next]').addEventListener('click', () => showCard(activeIndex + 1));
    track.addEventListener('pointerdown', (event) => {
      startX = event.clientX;
      startY = event.clientY;
    });
    track.addEventListener('pointerup', (event) => {
      if (startX === null || startY === null) return;
      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
        showCard(activeIndex + (deltaX < 0 ? 1 : -1));
      }
      startX = null;
      startY = null;
    });
    track.addEventListener('pointercancel', () => {
      startX = null;
      startY = null;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') showCard(activeIndex - 1);
      if (event.key === 'ArrowRight') showCard(activeIndex + 1);
    });
  }

  function initializeGallery() {
    const grid = document.getElementById('photo-grid');
    const count = document.getElementById('photo-count');
    count.textContent = String(BUNDLED_PHOTOS.length);
    BUNDLED_PHOTOS.forEach((name) => {
      const card = document.createElement('article');
      card.className = 'photo-card';
      const image = document.createElement('img');
      image.src = `foto/${encodeURIComponent(name)}`;
      image.alt = name;
      image.loading = 'lazy';
      const caption = document.createElement('span');
      caption.className = 'photo-caption';
      caption.textContent = name;
      card.append(image, caption);
      grid.appendChild(card);
    });
  }

  let audioContext;
  let musicTimer;
  let noteIndex = 0;
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];

  async function toggleMusic(button) {
    if (embedded) {
      const isPlaying = button.getAttribute('aria-pressed') === 'true';
      window.parent.postMessage({ type: isPlaying ? 'nada-music-pause' : 'nada-music-play' }, '*');
      button.setAttribute('aria-pressed', String(!isPlaying));
      button.querySelector('.music-label').textContent = isPlaying ? 'Putar musik' : 'Hentikan musik';
      return;
    }
    const isPlaying = button.getAttribute('aria-pressed') === 'true';
    if (isPlaying) {
      window.clearInterval(musicTimer);
      musicTimer = null;
      if (audioContext && audioContext.state !== 'closed') await audioContext.suspend();
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('.music-label').textContent = 'Putar musik';
      return;
    }

    try {
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) throw new Error('Browser ini tidak mendukung pemutaran musik.');
      if (!audioContext || audioContext.state === 'closed') audioContext = new AudioContextClass();
      await audioContext.resume();
      playNote();
      musicTimer = window.setInterval(playNote, 440);
      button.setAttribute('aria-pressed', 'true');
      button.querySelector('.music-label').textContent = 'Hentikan musik';
    } catch (error) {
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('.music-label').textContent = error instanceof Error ? error.message : 'Musik tidak tersedia';
    }
  }

  function playNote() {
    if (!audioContext || audioContext.state !== 'running') return;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.value = melody[noteIndex % melody.length];
    noteIndex += 1;
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.055, now + 0.035);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.37);
  }

  function initializePersistentShell() {
    const songUrl = 'song/lagu.mp3';
    const gallery = window.location.pathname.toLowerCase().includes('halaman');
    document.body.innerHTML = `
      <style>
        html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#17112a;font-family:Arial,sans-serif}
        #nada-shell-bar{height:44px;display:flex;align-items:center;justify-content:flex-end;padding:0 18px;background:#17112a;border-bottom:1px solid rgba(255,255,255,.12)}
        #nada-shell-music{display:inline-flex;align-items:center;gap:8px;border:0;color:#f2a7bc;background:none;cursor:pointer;font-size:12px}
        #nada-shell-music span:last-child{color:#b9afca}
        #nada-content{display:block;width:100%;height:calc(100% - 45px);border:0;background:#17112a}
      </style>
      <div id="nada-shell-bar"><button id="nada-shell-music" type="button" aria-pressed="false"><span aria-hidden="true">♫</span><span>Putar musik</span></button></div>
      <iframe id="nada-content" title="Halaman Nada untukmu"></iframe>
      <audio id="nada-persistent-audio" preload="auto" src="${songUrl}"></audio>
    `;
    const shellFrame = document.getElementById('nada-content');
    const shellAudio = document.getElementById('nada-persistent-audio');
    const shellMusic = document.getElementById('nada-shell-music');

    const openRoute = (target) => {
      if (target === 'register.html') {
        sessionStorage.removeItem('nada-untukmu-session');
        window.location.assign('register.html');
        return;
      }
      const isGallery = target.includes('halaman');
      shellFrame.src = `${isGallery ? 'halaman%20kedua.html' : 'utama.html'}?embed=1`;
      window.history.replaceState(null, '', isGallery ? '#galeri' : '#utama');
    };

    window.addEventListener('message', (event) => {
      if (event.source !== shellFrame.contentWindow) return;
      if (event.data?.type === 'nada-navigate') openRoute(event.data.target);
      if (event.data?.type === 'nada-music-play') shellMusic.click();
      if (event.data?.type === 'nada-music-pause' && !shellAudio.paused) shellMusic.click();
    });

    shellMusic.addEventListener('click', async () => {
      if (shellAudio.paused) {
        try {
          await shellAudio.play();
          shellMusic.setAttribute('aria-pressed', 'true');
          shellMusic.querySelector('span:last-child').textContent = 'Hentikan musik';
        } catch (error) {
          shellMusic.querySelector('span:last-child').textContent = 'Musik diblokir browser';
        }
      } else {
        shellAudio.pause();
        shellMusic.setAttribute('aria-pressed', 'false');
        shellMusic.querySelector('span:last-child').textContent = 'Putar musik';
      }
    });

    openRoute(gallery ? 'halaman%20kedua.html' : 'utama.html');
  }
})();
