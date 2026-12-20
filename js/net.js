window.NB = window.NB || {};

window.NB.NET = {
  peer: null,
  conn: null,
  role: 'offline',
  roomCode: '',
  ping: 0,
  pingInterval: null,
  guestInput: { dx: 0, dy: 0, pick: false, act: false, actJust: false, dash: false, toss: false },
  lastSync: 0,
  handlers: {},

  genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  },

  cleanup() {
    if (this.pingInterval) { clearInterval(this.pingInterval); this.pingInterval = null; }
    if (this.conn) { try { this.conn.close(); } catch (e) {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
    this.role = 'offline';
    this.roomCode = '';
  },

  _peerLoading: null,

  ensurePeerJS(onLoaded, onError) {
    if (typeof Peer !== 'undefined') { onLoaded(); return; }
    if (!this._peerLoading) {
      this._peerLoading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
        s.async = true;
        s.onload = () => (typeof Peer !== 'undefined' ? resolve() : reject(new Error('PeerJS undefined')));
        s.onerror = () => reject(new Error('CDN load failed'));
        document.head.appendChild(s);
      });
    }
    this._peerLoading.then(onLoaded).catch(() => {
      this._peerLoading = null;
      onError('Không tải được PeerJS (kiểm tra kết nối mạng hoặc dùng chế độ Local Co-op).');
    });
  },

  hostRoom(onReady, onError) {
    this.cleanup();
    this.ensurePeerJS(() => {
      const code = this.genCode();
      this.roomCode = code;
      this.role = 'online_host';
      this.peer = new Peer('nb25-' + code);
      this.peer.on('open', () => onReady(code));
      this.peer.on('error', err => onError('Lỗi tạo phòng: ' + err.type));
      this.peer.on('connection', c => {
        if (this.conn && this.conn.open) { c.close(); return; }
        this.conn = c;
        this.setupConn(c);
      });
    }, onError);
  },

  joinRoom(code, onOpen, onError) {
    this.cleanup();
    this.ensurePeerJS(() => {
      const cleanCode = code.trim().toUpperCase();
      this.roomCode = cleanCode;
      this.role = 'online_guest';
      this.peer = new Peer();
      this.peer.on('open', () => {
        const c = this.peer.connect('nb25-' + cleanCode, { reliable: false });
        this.conn = c;
        this.setupConn(c, onOpen);
      });
      this.peer.on('error', err => onError('Không tìm thấy phòng ' + cleanCode + ' (' + err.type + ')'));
    }, onError);
  },

  setupConn(c, onOpen) {
    c.on('open', () => {
      if (onOpen) onOpen();
      if (this.handlers.onConnect) this.handlers.onConnect(true);
      this.pingInterval = setInterval(() => {
        if (this.conn && this.conn.open) this.conn.send({ t: 'ping', ts: Date.now() });
      }, 2000);
    });

    c.on('data', msg => {
      if (msg.t === 'ping') {
        c.send({ t: 'pong', ts: msg.ts });
      } else if (msg.t === 'pong') {
        this.ping = Date.now() - msg.ts;
        if (this.handlers.onPing) this.handlers.onPing(this.ping);
      } else if (msg.t === 'select_lvl' && this.role === 'online_guest') {
        if (this.handlers.onSelectLevel) this.handlers.onSelectLevel(msg.lvl);
      } else if (msg.t === 'start_game' && this.role === 'online_guest') {
        if (this.handlers.onStartGame) this.handlers.onStartGame(msg.lvl);
      } else if (msg.t === 'input' && this.role === 'online_host') {
        const gi = this.guestInput;
        gi.dx = msg.d.dx; gi.dy = msg.d.dy; gi.act = msg.d.act;
        if (msg.d.pick) gi.pick = true;
        if (msg.d.actJust) gi.actJust = true;
        if (msg.d.dash) gi.dash = true;
        if (msg.d.toss) gi.toss = true;
      } else if (msg.t === 'snap' && this.role === 'online_guest') {
        if (this.handlers.onSnapshot) this.handlers.onSnapshot(msg.s);
      } else if (msg.t === 'emote') {
        if (this.handlers.onEmote) this.handlers.onEmote(msg.pid, msg.code);
      }
    });

    c.on('close', () => {
      if (this.pingInterval) { clearInterval(this.pingInterval); this.pingInterval = null; }
      if (this.handlers.onConnect) this.handlers.onConnect(false);
    });
  },

  send(payload) {
    if (this.conn && this.conn.open) this.conn.send(payload);
  }
};
