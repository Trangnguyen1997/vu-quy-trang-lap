const fs = require('fs');
const path = require('path');
const https = require('https');
const tls = require('tls');

let cachedHtml = null;

function getHtmlTemplate() {
  if (cachedHtml) return cachedHtml;

  const candidatePaths = [
    path.join(process.cwd(), 'index.html'),
    path.join(__dirname, '..', 'index.html'),
    path.join(__dirname, 'index.html')
  ];

  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath)) {
        cachedHtml = fs.readFileSync(filePath, 'utf8');
        return cachedHtml;
      }
    } catch (e) {
      console.warn('Could not read index.html from', filePath, e);
    }
  }

  return '';
}

function formatGuestName(raw) {
  if (!raw) return '';
  let str = '';
  try {
    str = decodeURIComponent(raw).trim();
  } catch (e) {
    str = String(raw).trim();
  }

  // Thay dấu + bằng khoảng trắng
  str = str.replace(/\+/g, ' ');

  // Thay dấu gạch nối và gạch dưới bằng khoảng trắng (ví dụ: bạn-Vy, ban-vy -> bạn Vy, ban vy)
  str = str.replace(/-/g, ' ');
  str = str.replace(/_/g, ' ');

  // Chuẩn hóa khoảng trắng kép
  str = str.replace(/\s+/g, ' ').trim();

  // Viết hoa chữ cái đầu mỗi từ cho trang trọng (ví dụ: "bạn vy" -> "Bạn Vy")
  str = str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return str.trim();
}

function extractGuestName(req) {
  try {
    // 1. Kiểm tra req.query từ Vercel Serverless framework
    if (req && req.query) {
      const q = req.query.to || req.query.guest || req.query.name || req.query.u || req.query.k;
      if (q && String(q).trim()) {
        return formatGuestName(String(q));
      }
    }

    // 2. Kiểm tra header gốc của Vercel rewrite hoặc URL
    const rawPath = (req && req.headers && (req.headers['x-matched-path'] || req.headers['x-vercel-original-url'] || req.headers['x-forwarded-uri'])) || (req && req.url) || '';
    const url = new URL(rawPath || '/', 'http://localhost');

    const query = url.searchParams.get('to') ||
                  url.searchParams.get('guest') ||
                  url.searchParams.get('name') ||
                  url.searchParams.get('u') ||
                  url.searchParams.get('k');
    if (query && query.trim()) {
      return formatGuestName(query);
    }

    // 3. Kiểm tra pathname (ví dụ: /ban-vy, /anh-tuan, /bạn-vy)
    let pathname = url.pathname.replace(/^\/+|\/+$/g, '').trim();
    if (pathname) {
      const staticExts = ['.html', '.js', '.css', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.mp3', '.ico', '.json', '.map'];
      const isStatic = staticExts.some(ext => pathname.toLowerCase().endsWith(ext));
      if (!isStatic) {
        if (pathname.startsWith('wedding-lap-trang/')) {
          pathname = pathname.replace(/^wedding-lap-trang\//, '').trim();
        }
        if (pathname !== 'wedding-lap-trang' && pathname !== 'index.html' && pathname !== 'api' && pathname !== '') {
          return formatGuestName(pathname);
        }
      }
    }
  } catch (e) {
    console.error('Error extracting guest name:', e);
  }
  return '';
}

function readRequestBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    if (typeof req.body === 'string') {
      try {
        return resolve(JSON.parse(req.body));
      } catch (e) {
        return resolve({});
      }
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 65536) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function postJson(urlStr, payload, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const body = JSON.stringify(payload);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Accept': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          'User-Agent': 'Mozilla/5.0 (compatible; WeddingInvitationRSVP/1.0)',
          ...extraHeaders
        },
        timeout: 12000
      },
      (resp) => {
        let data = '';
        resp.on('data', (chunk) => (data += chunk));
        resp.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch (e) {}
          resolve({ status: resp.statusCode || 0, json, raw: data });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Request timeout'));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function sendViaGmailSmtp({ user, pass, toList, subject, htmlBody }) {
  return new Promise((resolve, reject) => {
    const cleanPass = String(pass || '').replace(/\s+/g, '');
    const socket = tls.connect(
      { host: 'smtp.gmail.com', port: 465, servername: 'smtp.gmail.com', timeout: 12000 },
      () => {}
    );
    let buffer = '';
    let resolver = null;

    function nextReply() {
      return new Promise((res, rej) => {
        const tryParse = () => {
          const lines = buffer.split('\r\n');
          for (let i = 0; i < lines.length - 1; i++) {
            const line = lines[i];
            if (/^\d{3} /.test(line)) {
              const full = lines.slice(0, i + 1).join('\r\n');
              buffer = lines.slice(i + 1).join('\r\n');
              return res({ code: parseInt(line.slice(0, 3), 10), text: full });
            }
          }
          return false;
        };
        if (tryParse() !== false) return;
        resolver = (err) => {
          if (err) return rej(err);
          if (tryParse() !== false) resolver = null;
        };
      });
    }

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (resolver) resolver();
    });
    socket.on('timeout', () => {
      const err = new Error('SMTP timeout');
      if (resolver) resolver(err);
      socket.destroy();
      reject(err);
    });
    socket.on('error', (err) => {
      if (resolver) resolver(err);
      reject(err);
    });

    async function cmd(line, expectedCode) {
      if (line !== null) socket.write(line + '\r\n');
      const rep = await nextReply();
      if (expectedCode && rep.code !== expectedCode) {
        throw new Error(`SMTP ${rep.code}: ${rep.text}`);
      }
      return rep;
    }

    (async () => {
      try {
        await cmd(null, 220);
        await cmd('EHLO vu-quy-trang-lap.vercel.app', 250);
        await cmd('AUTH LOGIN', 334);
        await cmd(Buffer.from(user, 'utf8').toString('base64'), 334);
        await cmd(Buffer.from(cleanPass, 'utf8').toString('base64'), 235);
        await cmd(`MAIL FROM:<${user}>`, 250);
        for (const rcpt of toList) {
          await cmd(`RCPT TO:<${rcpt}>`, 250);
        }
        await cmd('DATA', 354);
        const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
        const encodedBody = Buffer.from(htmlBody, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');
        const message = [
          `From: =?UTF-8?B?${Buffer.from('Thiệp Cưới Văn Lập & Phương Trang', 'utf8').toString('base64')}?= <${user}>`,
          `To: ${toList.join(', ')}`,
          `Subject: ${encodedSubject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=UTF-8',
          'Content-Transfer-Encoding: base64',
          '',
          encodedBody
        ].join('\r\n');
        await cmd(message + '\r\n.', 250);
        try { await cmd('QUIT'); } catch (e) {}
        socket.end();
        resolve({ ok: true });
      } catch (err) {
        socket.destroy();
        reject(err);
      }
    })();
  });
}

module.exports = async (req, res) => {
  const reqUrl = req.url || '/';
  const cleanPath = reqUrl.split('?')[0];

  // API nhận xác nhận tham dự (RSVP) và gửi email thông báo server-side (tránh lỗi CORS/Zalo/Safari)
  if ((cleanPath === '/api/rsvp' || cleanPath === '/rsvp') && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = await readRequestBody(req);
      const guestName = String(body.guestName || 'Khách Quý').trim().slice(0, 160);
      const nowFormatted = String(
        body.time || new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
      ).slice(0, 120);
      const host = (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'vu-quy-trang-lap.vercel.app';
      const proto = (req.headers && req.headers['x-forwarded-proto'] ? String(req.headers['x-forwarded-proto']).split(',')[0].trim() : 'https');
      const siteOrigin = `${proto}://${host}`;
      const invitationUrl = String(body.invitationUrl || siteOrigin).slice(0, 500);

      const recipients = ['trangnguyen2637@gmail.com', 'lapsport95@gmail.com'];
      const emailSubject = `Xác Nhận Tham Dự Lễ Vu Quy: ${guestName}`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #682b40;">Thông Báo Xác Nhận Tham Dự Tiệc Cưới</h2>
          <p><strong>Khách mời:</strong> ${guestName}</p>
          <p><strong>Trạng thái:</strong> Đã bấm XÁC NHẬN THAM GIA</p>
          <p><strong>Thời gian xác nhận:</strong> ${nowFormatted}</p>
          <p><strong>Link thiệp:</strong> <a href="${invitationUrl}">${invitationUrl}</a></p>
        </div>
      `;

      const providerErrors = [];
      const defaultWeb3Key = '71d5f305-f3a5-499d-a5e5-cc68176e5e75';
      const configured = {
        gmail: Boolean(process.env.GMAIL_APP_PASSWORD),
        web3forms: Boolean(process.env.WEB3FORMS_ACCESS_KEY || defaultWeb3Key || process.env.WEB3FORMS_ACCESS_KEY_2),
        resend: Boolean(process.env.RESEND_API_KEY)
      };

      // 1. Ưu tiên gửi trực tiếp qua Gmail SMTP nếu có GMAIL_APP_PASSWORD trên Vercel
      if (process.env.GMAIL_APP_PASSWORD) {
        try {
          const gmailUser = process.env.GMAIL_USER || 'trangnguyen2637@gmail.com';
          await sendViaGmailSmtp({
            user: gmailUser,
            pass: process.env.GMAIL_APP_PASSWORD,
            toList: recipients,
            subject: emailSubject,
            htmlBody: emailHtml
          });
          res.statusCode = 200;
          return res.end(JSON.stringify({ ok: true, provider: 'gmail_smtp', to: recipients }));
        } catch (err) {
          console.error('Gmail SMTP failed:', err.message);
          providerErrors.push({ provider: 'gmail_smtp', error: err.message });
        }
      }

      // 2. Gửi qua Web3Forms (miễn phí, ổn định cao)
      const web3Keys = [process.env.WEB3FORMS_ACCESS_KEY || defaultWeb3Key, process.env.WEB3FORMS_ACCESS_KEY_2].filter(Boolean);
      if (web3Keys.length > 0) {
        const w3Results = [];
        for (const key of web3Keys) {
          try {
            const w3Res = await postJson('https://api.web3forms.com/submit', {
              access_key: key,
              subject: `Xac Nhan Tham Du Le Vu Quy: ${guestName}`,
              from_name: 'Thiep Cuoi Van Lap & Phuong Trang',
              Khach_Moi: guestName,
              Trang_Thai: 'Đã bấm XÁC NHẬN THAM GIA',
              Thoi_Gian_Xac_Nhan: nowFormatted,
              Link_Thiep_Gui: invitationUrl
            });
            const ok = w3Res.status >= 200 && w3Res.status < 300 && w3Res.json && w3Res.json.success === true;
            w3Results.push({ ok, status: w3Res.status, data: w3Res.json || w3Res.raw });
          } catch (err) {
            w3Results.push({ ok: false, error: err.message });
          }
        }
        if (w3Results.some((r) => r.ok)) {
          res.statusCode = 200;
          return res.end(JSON.stringify({ ok: true, provider: 'web3forms', results: w3Results }));
        }
      }

      // 3. Nếu có cấu hình RESEND_API_KEY trên Vercel, gửi trực tiếp qua Resend API
      if (process.env.RESEND_API_KEY) {
        const resendFrom = process.env.RESEND_FROM || 'Thiệp Cưới Văn Lập & Phương Trang <onboarding@resend.dev>';
        const resendRes = await postJson(
          'https://api.resend.com/emails',
          {
            from: resendFrom,
            to: recipients,
            subject: emailSubject,
            html: emailHtml
          },
          { Authorization: `Bearer ${process.env.RESEND_API_KEY}` }
        );
        if (resendRes.status >= 200 && resendRes.status < 300) {
          res.statusCode = 200;
          return res.end(JSON.stringify({ ok: true, provider: 'resend', data: resendRes.json }));
        }
      }

      // 4. ShipMyForm (miễn phí, không cần tạo key/biến môi trường, gửi thẳng tới từng email)
      const shipResults = [];
      for (const toEmail of recipients) {
        try {
          const shipRes = await postJson(
            `https://shipmyform.com/to/${encodeURIComponent(toEmail)}`,
            {
              _subject: emailSubject,
              name: guestName,
              status: 'Đã bấm XÁC NHẬN THAM GIA',
              time: nowFormatted,
              invitation_url: invitationUrl
            },
            {
              Origin: siteOrigin,
              Referer: `${siteOrigin}/`
            }
          );
          const ok =
            shipRes.status >= 200 &&
            shipRes.status < 300 &&
            (!shipRes.json || shipRes.json.ok !== false);
          shipResults.push({ to: toEmail, status: shipRes.status, ok, data: shipRes.json || shipRes.raw });
        } catch (err) {
          shipResults.push({ to: toEmail, ok: false, error: err.message });
        }
      }
      if (shipResults.some((r) => r.ok)) {
        res.statusCode = 200;
        return res.end(JSON.stringify({ ok: true, provider: 'shipmyform', results: shipResults }));
      }
      providerErrors.push({ provider: 'shipmyform', results: shipResults });

      // 5. Fallback FormSubmit AJAX (khi FormSubmit hoạt động trở lại)
      const attempts = [
        { to: 'trangnguyen2637@gmail.com', cc: 'lapsport95@gmail.com' },
        { to: 'lapsport95@gmail.com', cc: 'trangnguyen2637@gmail.com' }
      ];
      const results = [];
      for (const target of attempts) {
        const payload = {
          _subject: `Xác Nhận Tham Dự Lễ Vu Quy: ${guestName}`,
          _cc: target.cc,
          _captcha: 'false',
          _template: 'table',
          _url: invitationUrl,
          'Khách mời': guestName,
          'Trạng thái': 'Đã bấm XÁC NHẬN THAM GIA',
          'Thời gian xác nhận': nowFormatted,
          'Link thiệp gửi': invitationUrl
        };
        try {
          const fsRes = await postJson(
            `https://formsubmit.co/ajax/${encodeURIComponent(target.to)}`,
            payload,
            {
              Origin: siteOrigin,
              Referer: `${siteOrigin}/`
            }
          );
          const succeeded =
            fsRes.status >= 200 &&
            fsRes.status < 300 &&
            fsRes.json &&
            (fsRes.json.success === true || fsRes.json.success === 'true');
          results.push({ to: target.to, status: fsRes.status, ok: succeeded, data: fsRes.json || fsRes.raw });
          if (succeeded) {
            res.statusCode = 200;
            return res.end(JSON.stringify({ ok: true, provider: 'formsubmit', results }));
          }
        } catch (err) {
          results.push({ to: target.to, ok: false, error: err.message });
        }
      }

      res.statusCode = 200;
      return res.end(JSON.stringify({ ok: false, provider: 'formsubmit', configured, providerErrors, results }));
    } catch (err) {
      res.statusCode = 500;
      return res.end(JSON.stringify({ ok: false, error: err.message }));
    }
  }

  // Fallback an toàn: Đảm bảo style.css và script.js luôn trả về đúng MIME type kể cả khi có query string ?v=
  if (cleanPath === '/style.css') {
    const candidatePaths = [
      path.join(process.cwd(), 'style.css'),
      path.join(__dirname, '..', 'style.css'),
      path.join(__dirname, 'style.css')
    ];
    for (const filePath of candidatePaths) {
      try {
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.end(fs.readFileSync(filePath, 'utf8'));
        }
      } catch (err) {
        console.warn('Cannot read style.css from', filePath, err);
      }
    }
  }

  if (cleanPath === '/script.js') {
    const candidatePaths = [
      path.join(process.cwd(), 'script.js'),
      path.join(__dirname, '..', 'script.js'),
      path.join(__dirname, 'script.js')
    ];
    for (const filePath of candidatePaths) {
      try {
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.end(fs.readFileSync(filePath, 'utf8'));
        }
      } catch (err) {
        console.warn('Cannot read script.js from', filePath, err);
      }
    }
  }

  let html = getHtmlTemplate();
  if (!html) {
    res.statusCode = 500;
    return res.end('Lỗi: Không tìm thấy giao diện thiệp cưới');
  }

  const host = (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'wedding-lap-trang.vercel.app';
  const proto = (req.headers && req.headers['x-forwarded-proto']) || 'https';
  const baseUrl = `${proto}://${host}`;

  let requestPath = (req.headers && (req.headers['x-vercel-original-url'] || req.headers['x-forwarded-uri'] || req.headers['x-matched-path'])) || reqUrl || '/';
  if (requestPath.startsWith('/api/index.js')) {
    requestPath = requestPath.replace('/api/index.js', '') || '/';
  } else if (requestPath.startsWith('/api')) {
    requestPath = requestPath.replace('/api', '') || '/';
  }
  if (!requestPath.startsWith('/')) {
    requestPath = '/' + requestPath;
  }

  function getWeddingRelationship(name) {
    if (!name || typeof name !== 'string' || !name.trim()) {
      return {
        guestTitle: 'Quý khách',
        guestPronoun: 'quý khách',
        guestPronounCap: 'Quý khách',
        couple: 'chúng tôi',
        coupleCap: 'Chúng tôi',
        ofCouple: 'của chúng tôi'
      };
    }

    const rawLower = name.trim().toLowerCase();
    const nonAccent = rawLower
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');

    // 1. Nhóm Bác, Cô, Chú, Dì, Cậu, Dượng, Thím, Mợ, Ông, Bà
    if (
      /^(ông bà|ong ba|ongba)\b/i.test(rawLower) || /^(ông bà|ong ba|ongba)\b/i.test(nonAccent) ||
      /\b(ông bà|ong ba)\b/i.test(rawLower) || /\b(ông bà|ong ba)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'ông bà',
        guestPronounCap: 'Ông bà',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (
      /^(cô chú|co chu|cochu)\b/i.test(rawLower) || /^(cô chú|co chu|cochu)\b/i.test(nonAccent) ||
      /\b(cô chú|co chu)\b/i.test(rawLower) || /\b(cô chú|co chu)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'cô chú',
        guestPronounCap: 'Cô chú',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (
      /^(chú thím|chu thim)\b/i.test(rawLower) || /^(chú thím|chu thim)\b/i.test(nonAccent) ||
      /\b(chú thím|chu thim)\b/i.test(rawLower) || /\b(chú thím|chu thim)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'chú thím',
        guestPronounCap: 'Chú thím',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (
      /^(dì dượng|di duong)\b/i.test(rawLower) || /^(dì dượng|di duong)\b/i.test(nonAccent) ||
      /\b(dì dượng|di duong)\b/i.test(rawLower) || /\b(dì dượng|di duong)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'dì dượng',
        guestPronounCap: 'Dì dượng',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (
      /^(cậu mợ|cau mo)\b/i.test(rawLower) || /^(cậu mợ|cau mo)\b/i.test(nonAccent) ||
      /\b(cậu mợ|cau mo)\b/i.test(rawLower) || /\b(cậu mợ|cau mo)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'cậu mợ',
        guestPronounCap: 'Cậu mợ',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(ông|ong)\b/i.test(rawLower) || /^(ông|ong)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'ông',
        guestPronounCap: 'Ông',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(bà|ba)\b/i.test(rawLower) || /^(bà|ba)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'bà',
        guestPronounCap: 'Bà',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(bác|bac)\b/i.test(rawLower) || /^(bác|bac)\b/i.test(nonAccent) || /\b(bác|bac)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'bác',
        guestPronounCap: 'Bác',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(chú|chu)\b/i.test(rawLower) || /^(chú|chu)\b/i.test(nonAccent) || /\b(chú|chu)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'chú',
        guestPronounCap: 'Chú',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(cô|co)\b/i.test(rawLower) || /^(cô|co)\b/i.test(nonAccent) || /\b(cô|co)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'cô',
        guestPronounCap: 'Cô',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(dì|di)\b/i.test(rawLower) || /^(dì|di)\b/i.test(nonAccent) || /\b(dì|di)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'dì',
        guestPronounCap: 'Dì',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(cậu|cau)\b/i.test(rawLower) || /^(cậu|cau)\b/i.test(nonAccent) || /\b(cậu|cau)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'cậu',
        guestPronounCap: 'Cậu',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(dượng|duong)\b/i.test(rawLower) || /^(dượng|duong)\b/i.test(nonAccent) || /\b(dượng|duong)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'dượng',
        guestPronounCap: 'Dượng',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(thím|thim)\b/i.test(rawLower) || /^(thím|thim)\b/i.test(nonAccent) || /\b(thím|thim)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'thím',
        guestPronounCap: 'Thím',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }
    if (/^(mợ|mo)\b/i.test(rawLower) || /^(mợ|mo)\b/i.test(nonAccent) || /\b(mợ|mo)\b/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'mợ',
        guestPronounCap: 'Mợ',
        couple: 'chúng con',
        coupleCap: 'Chúng con',
        ofCouple: 'của chúng con'
      };
    }

    // 2. Nhóm Anh / Chị
    // Case bổ sung: Gia đình anh chị / Gia đình anh... / Gia đình chị... -> xưng tụi em
    if (
      /(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+(anh chị|anh chi|ac)($|[\s,._\-/+])/i.test(rawLower) ||
      /(^|[\s,._\-/+])(gia dinh|gd)\s+(anh chi|ac)($|[\s,._\-/+])/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'gia đình anh chị',
        guestPronounCap: 'Gia đình anh chị',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }
    if (
      /(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+anh($|[\s,._\-/+])/i.test(rawLower) ||
      /(^|[\s,._\-/+])(gia dinh|gd)\s+anh($|[\s,._\-/+])/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'gia đình anh',
        guestPronounCap: 'Gia đình anh',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }
    if (
      /(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+(chị|chi)($|[\s,._\-/+])/i.test(rawLower) ||
      /(^|[\s,._\-/+])(gia dinh|gd)\s+chi($|[\s,._\-/+])/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'gia đình chị',
        guestPronounCap: 'Gia đình chị',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }
    if (
      /^(anh chị|anh chi|ac)\b/i.test(rawLower) || /^(anh chị|anh chi|ac)\b/i.test(nonAccent) ||
      /\b(anh chị|anh chi|ac)\b/i.test(rawLower) || /\b(anh chị|anh chi|ac)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'anh chị',
        guestPronounCap: 'Anh chị',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }
    if (/^(anh)\b/i.test(rawLower) || /^(anh)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'anh',
        guestPronounCap: 'Anh',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }
    if (/^(chị|chi)\b/i.test(rawLower) || /^(chị|chi)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'chị',
        guestPronounCap: 'Chị',
        couple: 'tụi em',
        coupleCap: 'Tụi em',
        ofCouple: 'của tụi em'
      };
    }

    // 3. Nhóm Em
    if (/^(em|bé|be)\b/i.test(rawLower) || /^(em|bé|be)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'em',
        guestPronounCap: 'Em',
        couple: 'anh chị',
        coupleCap: 'Anh chị',
        ofCouple: 'của anh chị'
      };
    }
    // Case bổ sung: trong tên có chứa Em/em hoặc Bé/bé cùng vợ chồng/2 em
    if (
      /(^|[\s,._\-/+])(vợ chồng|vo chong|vc|hai|2)($|[\s,._\-/+])/i.test(rawLower) &&
      /(^|[\s,._\-/+])(em|bé|be)($|[\s,._\-/+])/i.test(rawLower)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'hai em',
        guestPronounCap: 'Hai em',
        couple: 'anh chị',
        coupleCap: 'Anh chị',
        ofCouple: 'của anh chị'
      };
    }
    // Case bổ sung: trong tên có chứa từ Em, em hoặc Bé, bé (ở bất kỳ vị trí nào)
    if (/(^|[\s,._\-/+])(em|bé|be)($|[\s,._\-/+])/i.test(rawLower)) {
      return {
        guestTitle: name,
        guestPronoun: 'em',
        guestPronounCap: 'Em',
        couple: 'anh chị',
        coupleCap: 'Anh chị',
        ofCouple: 'của anh chị'
      };
    }

    // 4. Nhóm Bạn Bè / Vợ chồng bạn
    if (
      /^(vợ chồng|vo chong|vc)\b/i.test(rawLower) || /^(vợ chồng|vo chong|vc)\b/i.test(nonAccent) ||
      /\b(vợ chồng|vo chong|vc)\b/i.test(rawLower) || /\b(vợ chồng|vo chong|vc)\b/i.test(nonAccent)
    ) {
      return {
        guestTitle: name,
        guestPronoun: 'hai bạn',
        guestPronounCap: 'Hai bạn',
        couple: 'tụi mình',
        coupleCap: 'Tụi mình',
        ofCouple: 'của tụi mình'
      };
    }
    if (/^(bạn|ban)\b/i.test(rawLower) || /^(bạn|ban)\b/i.test(nonAccent)) {
      return {
        guestTitle: name,
        guestPronoun: 'bạn',
        guestPronounCap: 'Bạn',
        couple: 'tụi mình',
        coupleCap: 'Tụi mình',
        ofCouple: 'của tụi mình'
      };
    }

    // Tên riêng người khác không tiền tố -> Bạn bè
    return {
      guestTitle: name,
      guestPronoun: 'bạn',
      guestPronounCap: 'Bạn',
      couple: 'tụi mình',
      coupleCap: 'Tụi mình',
      ofCouple: 'của tụi mình'
    };
  }

  function getWeddingPronoun(name) {
    return getWeddingRelationship(name).ofCouple;
  }

  const masterUrl = baseUrl;
  const guestName = extractGuestName(req);
  const rel = getWeddingRelationship(guestName);
  const pronoun = rel.ofCouple;
  const pageTitle = guestName ? `Văn Lập & Phương Trang • Kính Mời ${guestName}` : 'Văn Lập & Phương Trang';
  const shareDesc = guestName
    ? `Trân trọng kính mời ${guestName} đến tham dự tiệc cưới ${pronoun}`
    : 'Trân trọng kính mời đến tham dự tiệc cưới của chúng tôi';
  const ogImage = `${masterUrl}/images/og_preview_1200x630.jpg?v=1`;
  const shareUrl = guestName ? `${masterUrl}${requestPath}` : masterUrl;
  const safeShareUrl = shareUrl.replace(/&/g, '&amp;');
  const safePageTitle = pageTitle.replace(/&/g, '&amp;');
  const safeShareDesc = shareDesc.replace(/"/g, '&quot;');

  // Thay thế dynamic meta tags:
  // - Khi có tên khách: og:title và og:description gắn thẳng tên khách, không dùng chữ 'bạn và người thương'
  // - Ảnh xem trước chuẩn 1200x900
  html = html.replace(/<title>.*?<\/title>/i, `<title>${pageTitle}</title>`);
  html = html.replace(/<link\s+rel=["']canonical["'].*?>/i, `<link rel="canonical" href="${safeShareUrl}">`);
  html = html.replace(/<meta\s+property=["']og:url["'].*?>/i, `<meta property="og:url" content="${safeShareUrl}">`);
  html = html.replace(/<meta\s+property=["']og:title["'].*?>/i, `<meta property="og:title" content="${safePageTitle}">`);
  html = html.replace(/<meta\s+property=["']og:description["'].*?>/i, `<meta property="og:description" content="${safeShareDesc}">`);
  html = html.replace(/<meta\s+property=["']og:image["'].*?>/i, `<meta property="og:image" content="${ogImage}">`);
  html = html.replace(/<meta\s+property=["']og:image:secure_url["'].*?>/i, `<meta property="og:image:secure_url" content="${ogImage}">`);
  html = html.replace(/<meta\s+property=["']og:image:width["'].*?>/i, `<meta property="og:image:width" content="1200">`);
  html = html.replace(/<meta\s+property=["']og:image:height["'].*?>/i, `<meta property="og:image:height" content="630">`);
  html = html.replace(/<meta\s+name=["']twitter:title["'].*?>/i, `<meta name="twitter:title" content="${safePageTitle}">`);
  html = html.replace(/<meta\s+name=["']twitter:description["'].*?>/i, `<meta name="twitter:description" content="${safeShareDesc}">`);
  html = html.replace(/<meta\s+name=["']twitter:image["'].*?>/i, `<meta name="twitter:image" content="${ogImage}">`);
  html = html.replace(/<meta\s+name=["']description["'].*?>/i, `<meta name="description" content="${safeShareDesc}">`);

  // Điền trước tên khách vào DOM để không bị giật nhấp nháy khi vừa load
  if (guestName) {
    html = html.replace(
      /<span[^>]*\bid=["']guest-name-outer["'][^>]*>.*?<\/span>/i,
      `<span class="guest-name-text" id="guest-name-outer" style="display: inline-block;">${guestName}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']invitation-tail["'][^>]*>.*?<\/span>/i,
      `<span class="invitation-tail" id="invitation-tail" style="display: inline-block;">TỚI THAM DỰ TIỆC CƯỚI</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']inside-guest-name["'][^>]*>.*?<\/span>/i,
      `<span class="ic-guest-name" id="inside-guest-name" style="display: inline-block;">${guestName}</span>`
    );
    html = html.replace(
      /<h2[^>]*\bid=["']reception-guest-name["'][^>]*>.*?<\/h2>/i,
      `<h2 class="reception-guest-title" id="reception-guest-name" style="display: block;">${guestName}</h2>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']reception-guest-tail["'][^>]*>.*?<\/span>/i,
      `<span class="min-guest-tail" id="reception-guest-tail" style="display: block;">TỚI THAM DỰ TIỆC CƯỚI</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-guest-name["'][^>]*>.*?<\/span>/i,
      `<span class="rsvp-guest-highlight" id="rsvp-guest-name">${guestName}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-desc-couple["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-desc-couple">${rel.couple}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-presence-guest["'][^>]*>.*?<\/span>/i,
      `<span class="rsvp-presence-guest" id="rsvp-presence-guest">${guestName}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-presence-us["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-presence-us">${rel.ofCouple}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-banner-guest["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-banner-guest">${guestName}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-banner-couple["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-banner-couple">${rel.coupleCap}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-banner-you["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-banner-you">${rel.guestPronoun}</span>`
    );
    html = html.replace(
      /<strong[^>]*\bid=["']rsvp-confirm-guest-name["'][^>]*>.*?<\/strong>/i,
      `<strong id="rsvp-confirm-guest-name">${guestName}</strong>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-confirm-question-guest["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-confirm-question-guest">${rel.guestPronounCap}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-confirm-of-couple["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-confirm-of-couple">${rel.ofCouple}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-confirm-sub-guest["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-confirm-sub-guest">${rel.guestPronoun}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-confirm-sub-couple["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-confirm-sub-couple">${rel.ofCouple}</span>`
    );
    html = html.replace(
      /<strong[^>]*\bid=["']rsvp-modal-guest-name["'][^>]*>.*?<\/strong>/i,
      `<strong id="rsvp-modal-guest-name">${guestName}</strong>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-modal-of-couple["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-modal-of-couple">${rel.ofCouple}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-modal-couple-cap["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-modal-couple-cap">${rel.coupleCap}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']rsvp-modal-sub-guest["'][^>]*>.*?<\/span>/i,
      `<span id="rsvp-modal-sub-guest">${rel.guestPronoun}</span>`
    );
    html = html.replace(
      /<span[^>]*\bid=["']footer-guest-name["'][^>]*>.*?<\/span>/i,
      `<span id="footer-guest-name">${guestName.toUpperCase()}</span>`
    );
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  return res.end(html);
};
