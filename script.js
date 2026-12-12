/* ==========================================================================
   WEDDING INVITATION - JAVASCRIPT
   Nhạc Nền: Váy Cưới - ERIK x Kai Đinh
   Hiệu Ứng Bấm Rớt Nơ Lụa & Mở Cánh Thiệp 3D
   Hồ Văn Lập & Nguyễn Thị Phương Trang
   ========================================================================== */

let isMusicPlaying = false;
let isOpening = false;
let currentGuestName = '';
let hasOpenedEnvelope = false; // Đã bấm mở thiệp hay chưa
let userManuallyPaused = false; // Người dùng có chủ động bấm nút tròn tắt nhạc hay không
let wasPlayingBeforeLeave = false; // Nhạc có đang phát trước khi rời web hay không

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // HỆ THỐNG XÁC ĐỊNH DANH XƯNG & QUAN HỆ XƯNG HÔ CHUẨN XÁC VIỆT NAM
    // - Bác, Chú, Cô, Dì, Cậu, Dượng, Thím, Mợ, Ông, Bà -> Khách là bậc bề trên, Cặp đôi xưng "chúng con"
    // - Anh, Chị, Anh Chị, AC -> Khách là anh/chị, Cặp đôi xưng "tụi em"
    // - Em, Bé -> Khách là em nhỏ, Cặp đôi xưng "anh chị"
    // - Bạn bè, Vợ chồng, VC hoặc tên riêng -> Cặp đôi xưng "tụi mình"
    // - Mặc định -> "chúng tôi" & "quý khách"
    // -------------------------------------------------------------------------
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

    // -------------------------------------------------------------------------
    // CÁ NHÂN HÓA TÊN KHÁCH MỜI (VÍ DỤ: /bạn Thịnh, ?to=bạn Thịnh, #bạn Thịnh)
    // -------------------------------------------------------------------------
    function initGuestPersonalization() {
        let guestName = '';

        // 1. Kiểm tra query param (?to=..., ?guest=..., ?name=..., ?u=..., ?k=...)
        const urlParams = new URLSearchParams(window.location.search);
        const queryName = urlParams.get('to') || urlParams.get('guest') || urlParams.get('name') || urlParams.get('u') || urlParams.get('k');
        if (queryName && queryName.trim()) {
            guestName = queryName.trim();
        }

        // 2. Kiểm tra hash (#co-linh, #to=co-linh, #/co-linh)
        if (!guestName && window.location.hash) {
            let hash = decodeURIComponent(window.location.hash).replace(/^#\/?/, '').trim();
            if (hash.toLowerCase().startsWith('to=')) {
                hash = hash.substring(3).trim();
            }
            if (hash) {
                guestName = hash;
            }
        }

        // 3. Kiểm tra pathname (ví dụ: /bạn Thịnh, /wedding-lap-trang/bạn Thịnh)
        if (!guestName && window.location.pathname) {
            try {
                let path = decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '').trim();
                const staticExts = ['.html', '.js', '.css', '.png', '.jpg', '.jpeg', '.svg', '.mp3', '.ico', '.json', '.map'];
                const isStatic = staticExts.some(ext => path.toLowerCase().endsWith(ext));
                if (!isStatic) {
                    if (path.startsWith('wedding-lap-trang/')) {
                        path = path.replace(/^wedding-lap-trang\//, '').trim();
                    }
                    if (path !== 'wedding-lap-trang' && path !== 'index.html' && path !== '') {
                        guestName = path;
                    }
                }
            } catch (e) {
                console.log('Error decoding pathname:', e);
            }
        }

        if (guestName) {
            try {
                guestName = decodeURIComponent(guestName);
            } catch (e) {}

            // Thay dấu + bằng khoảng trắng nếu có
            guestName = guestName.replace(/\+/g, ' ').trim();
            // Thay dấu gạch nối và gạch dưới bằng khoảng trắng (ví dụ: bạn-Vy, ban-vy -> bạn Vy)
            guestName = guestName.replace(/[-_]/g, ' ');
            // Chuẩn hóa khoảng trắng
            guestName = guestName.replace(/\s+/g, ' ').trim();

            // Viết hoa chữ cái đầu cho từng từ (ví dụ: "bạn vy" -> "Bạn Vy")
            guestName = guestName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            currentGuestName = guestName;

            const rel = getWeddingRelationship(guestName);
            const pronoun = rel.ofCouple;

            // Hiển thị tên khách ở ngoài bì thư: TRÂN TRỌNG KÍNH MỜI / BẠN VY / TỚI THAM DỰ TIỆC CƯỚI
            const outerBadge = document.getElementById('guest-name-outer');
            if (outerBadge) {
                outerBadge.textContent = guestName;
                outerBadge.style.display = 'inline-block';
            }
            const inviteTail = document.getElementById('invitation-tail');
            if (inviteTail) {
                inviteTail.textContent = 'TỚI THAM DỰ TIỆC CƯỚI';
                inviteTail.style.display = 'inline-block';
            }

            // Hiển thị tên khách tại mục Thông Tin Tiệc Cưới: TRÂN TRỌNG KÍNH MỜI <Tên Khách> TỚI THAM DỰ TIỆC CƯỚI
            const receptionGuest = document.getElementById('reception-guest-name');
            if (receptionGuest) {
                receptionGuest.textContent = guestName;
                receptionGuest.style.display = 'block';
            }
            const receptionTail = document.getElementById('reception-guest-tail');
            if (receptionTail) {
                receptionTail.textContent = 'TỚI THAM DỰ TIỆC CƯỚI';
                receptionTail.style.display = 'block';
            }

            // Hiển thị tên khách trên tấm thiệp cưới 3D bên trong
            const insideGuest = document.getElementById('inside-guest-name');
            if (insideGuest) {
                insideGuest.textContent = guestName;
            }

            // =========================================================================
            // CẬP NHẬT CÁC CÂU XƯNG HÔ CHUẨN XÁC TẠI MỤC XÁC NHẬN THAM GIA (RSVP) & MODALS
            // =========================================================================
            // 1. Dòng Kính gửi trên thẻ RSVP
            const rsvpGuest = document.getElementById('rsvp-guest-name');
            if (rsvpGuest) {
                rsvpGuest.textContent = guestName;
            }

            // 2. Dòng mô tả RSVP: "để [chúng con / tụi em / tụi mình / anh chị / chúng tôi] chuẩn bị..."
            const rsvpDescCouple = document.getElementById('rsvp-desc-couple');
            if (rsvpDescCouple) {
                rsvpDescCouple.textContent = rel.couple;
            }

            // 3. Banner thông báo thành công trên thẻ RSVP:
            // "[Tên khách] đã xác nhận... [Chúng con / Tụi em / Tụi mình / Chúng tôi] rất hân hạnh được đón tiếp [bác / anh / chị / em / bạn / quý khách]."
            const rsvpBannerGuest = document.getElementById('rsvp-banner-guest');
            if (rsvpBannerGuest) {
                rsvpBannerGuest.textContent = guestName;
            }
            const rsvpBannerCouple = document.getElementById('rsvp-banner-couple');
            if (rsvpBannerCouple) {
                rsvpBannerCouple.textContent = rel.coupleCap;
            }
            const rsvpBannerYou = document.getElementById('rsvp-banner-you');
            if (rsvpBannerYou) {
                rsvpBannerYou.textContent = rel.guestPronoun;
            }

            // 4. Dòng sự hiện diện:
            // "Sự hiện diện của [Tên khách] là niềm vinh hạnh to lớn [của chúng con / của tụi em / của tụi mình / của chúng tôi]!"
            const rsvpPresenceGuest = document.getElementById('rsvp-presence-guest');
            if (rsvpPresenceGuest) {
                rsvpPresenceGuest.textContent = guestName;
            }
            const rsvpPresenceUs = document.getElementById('rsvp-presence-us');
            if (rsvpPresenceUs) {
                rsvpPresenceUs.textContent = rel.ofCouple;
            }

            // 5. Popup Confirm trước khi xác nhận:
            // "Kính gửi [Tên khách], [Bác / Anh / Chị / Em / Bạn / Quý khách] có chắc chắn muốn gửi xác nhận tham dự tiệc cưới [của chúng con / ...]?"
            const rsvpConfirmGuest = document.getElementById('rsvp-confirm-guest-name');
            if (rsvpConfirmGuest) {
                rsvpConfirmGuest.textContent = guestName;
            }
            const rsvpConfirmQuestionGuest = document.getElementById('rsvp-confirm-question-guest');
            if (rsvpConfirmQuestionGuest) {
                rsvpConfirmQuestionGuest.textContent = rel.guestPronounCap;
            }
            const rsvpConfirmOfCouple = document.getElementById('rsvp-confirm-of-couple');
            if (rsvpConfirmOfCouple) {
                rsvpConfirmOfCouple.textContent = rel.ofCouple;
            }
            const rsvpConfirmSubGuest = document.getElementById('rsvp-confirm-sub-guest');
            if (rsvpConfirmSubGuest) {
                rsvpConfirmSubGuest.textContent = rel.guestPronoun;
            }
            const rsvpConfirmSubCouple = document.getElementById('rsvp-confirm-sub-couple');
            if (rsvpConfirmSubCouple) {
                rsvpConfirmSubCouple.textContent = rel.ofCouple;
            }

            // 6. Popup Thành Công:
            // "Trân trọng cảm ơn [Tên khách] đã gửi xác nhận tham dự tiệc cưới [của chúng con / ...]!"
            // "[Chúng con / Tụi em / Tụi mình / Chúng tôi] đã ghi nhận thông tin và rất mong chờ được cùng [bác / anh / chị / ...] sẻ chia..."
            const rsvpModalGuest = document.getElementById('rsvp-modal-guest-name');
            if (rsvpModalGuest) {
                rsvpModalGuest.textContent = guestName;
            }
            const rsvpModalOfCouple = document.getElementById('rsvp-modal-of-couple');
            if (rsvpModalOfCouple) {
                rsvpModalOfCouple.textContent = rel.ofCouple;
            }
            const rsvpModalCoupleCap = document.getElementById('rsvp-modal-couple-cap');
            if (rsvpModalCoupleCap) {
                rsvpModalCoupleCap.textContent = rel.coupleCap;
            }
            const rsvpModalSubGuest = document.getElementById('rsvp-modal-sub-guest');
            if (rsvpModalSubGuest) {
                rsvpModalSubGuest.textContent = rel.guestPronoun;
            }

            const footerGuest = document.getElementById('footer-guest-name');
            if (footerGuest) {
                footerGuest.textContent = guestName.toUpperCase();
            }

            // Cập nhật tiêu đề trang và Open Graph meta tags đúng câu chữ người dùng yêu cầu:
            const pageTitle = guestName ? `Văn Lập & Phương Trang • Kính Mời ${guestName}` : 'Văn Lập & Phương Trang';
            const inviteDesc = `Trân trọng kính mời ${guestName} đến tham dự tiệc cưới ${pronoun}`;
            document.title = pageTitle;

            const ogTitleMeta = document.querySelector('meta[property="og:title"]');
            if (ogTitleMeta) ogTitleMeta.setAttribute('content', pageTitle);
            const ogDescMeta = document.querySelector('meta[property="og:description"]');
            if (ogDescMeta) ogDescMeta.setAttribute('content', inviteDesc);
            const twTitleMeta = document.querySelector('meta[name="twitter:title"]');
            if (twTitleMeta) twTitleMeta.setAttribute('content', pageTitle);
            const twDescMeta = document.querySelector('meta[name="twitter:description"]');
            if (twDescMeta) twDescMeta.setAttribute('content', inviteDesc);
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) metaDesc.setAttribute('content', inviteDesc);
        } else {
            // Trường hợp truy cập trực tiếp không có tên khách mời
            const rel = getWeddingRelationship('');
            const receptionGuest = document.getElementById('reception-guest-name');
            if (receptionGuest) {
                receptionGuest.textContent = 'Quý Khách';
                receptionGuest.style.display = 'block';
            }
            const receptionTail = document.getElementById('reception-guest-tail');
            if (receptionTail) {
                receptionTail.textContent = 'TỚI THAM DỰ TIỆC CƯỚI';
                receptionTail.style.display = 'block';
            }
            const rsvpDescCouple = document.getElementById('rsvp-desc-couple');
            if (rsvpDescCouple) rsvpDescCouple.textContent = rel.couple;
            const rsvpBannerGuest = document.getElementById('rsvp-banner-guest');
            if (rsvpBannerGuest) rsvpBannerGuest.textContent = 'Quý khách';
            const rsvpBannerCouple = document.getElementById('rsvp-banner-couple');
            if (rsvpBannerCouple) rsvpBannerCouple.textContent = rel.coupleCap;
            const rsvpBannerYou = document.getElementById('rsvp-banner-you');
            if (rsvpBannerYou) rsvpBannerYou.textContent = rel.guestPronoun;
            const rsvpPresenceGuest = document.getElementById('rsvp-presence-guest');
            if (rsvpPresenceGuest) rsvpPresenceGuest.textContent = 'Quý khách';
            const rsvpPresenceUs = document.getElementById('rsvp-presence-us');
            if (rsvpPresenceUs) rsvpPresenceUs.textContent = rel.ofCouple;
            const rsvpConfirmGuest = document.getElementById('rsvp-confirm-guest-name');
            if (rsvpConfirmGuest) rsvpConfirmGuest.textContent = 'Quý khách';
            const rsvpConfirmQuestionGuest = document.getElementById('rsvp-confirm-question-guest');
            if (rsvpConfirmQuestionGuest) rsvpConfirmQuestionGuest.textContent = rel.guestPronounCap;
            const rsvpConfirmOfCouple = document.getElementById('rsvp-confirm-of-couple');
            if (rsvpConfirmOfCouple) rsvpConfirmOfCouple.textContent = rel.ofCouple;
            const rsvpConfirmSubGuest = document.getElementById('rsvp-confirm-sub-guest');
            if (rsvpConfirmSubGuest) rsvpConfirmSubGuest.textContent = rel.guestPronoun;
            const rsvpConfirmSubCouple = document.getElementById('rsvp-confirm-sub-couple');
            if (rsvpConfirmSubCouple) rsvpConfirmSubCouple.textContent = rel.ofCouple;
            const rsvpModalGuest = document.getElementById('rsvp-modal-guest-name');
            if (rsvpModalGuest) rsvpModalGuest.textContent = 'Quý khách';
            const rsvpModalOfCouple = document.getElementById('rsvp-modal-of-couple');
            if (rsvpModalOfCouple) rsvpModalOfCouple.textContent = rel.ofCouple;
            const rsvpModalCoupleCap = document.getElementById('rsvp-modal-couple-cap');
            if (rsvpModalCoupleCap) rsvpModalCoupleCap.textContent = rel.coupleCap;
            const rsvpModalSubGuest = document.getElementById('rsvp-modal-sub-guest');
            if (rsvpModalSubGuest) rsvpModalSubGuest.textContent = rel.guestPronoun;
        }
    }

    initGuestPersonalization();

    const localAudio = document.getElementById('local-audio');
    const musicToggleBtn = document.getElementById('music-toggle');

    // Đồng bộ trạng thái nút xoay đĩa nhạc với sự kiện phát/dừng của audio
    if (localAudio) {
        localAudio.addEventListener('play', () => {
            isMusicPlaying = true;
            if (musicToggleBtn) musicToggleBtn.classList.add('playing');
        });
        localAudio.addEventListener('pause', () => {
            isMusicPlaying = false;
            if (musicToggleBtn) musicToggleBtn.classList.remove('playing');
        });
        localAudio.addEventListener('ended', () => {
            isMusicPlaying = false;
            if (musicToggleBtn) musicToggleBtn.classList.remove('playing');
        });
    }

    // PHÁT NHẠC VÁY CƯỚI - ERIK (Chạy nền thuần audio MP3, không bao giờ nhảy pop-up hay clip video trên Zalo/Messenger)
    function playVayCuoiMusic() {
        if (!localAudio) return;
        try {
            const p = localAudio.play();
            if (p !== undefined) {
                p.then(() => {
                    isMusicPlaying = true;
                    if (musicToggleBtn) musicToggleBtn.classList.add('playing');
                }).catch(err => {
                    console.log('Audio playback prevented:', err);
                });
            } else {
                isMusicPlaying = true;
                if (musicToggleBtn) musicToggleBtn.classList.add('playing');
            }
        } catch (e) {
            console.log('Audio error:', e);
        }
    }

    function pauseVayCuoiMusic() {
        if (localAudio) {
            try { localAudio.pause(); } catch (e) {}
        }
        isMusicPlaying = false;
        if (musicToggleBtn) musicToggleBtn.classList.remove('playing');
    }

    // Nút bật/tắt nhạc tròn ở góc màn hình: Chặn lan truyền mọi tương tác chạm để KHÔNG DỪNG tự scroll
    if (musicToggleBtn) {
        const swallowEvent = (e) => {
            e.stopPropagation();
        };
        musicToggleBtn.addEventListener('touchstart', swallowEvent, { passive: true });
        musicToggleBtn.addEventListener('touchend', swallowEvent, { passive: true });
        musicToggleBtn.addEventListener('touchmove', swallowEvent, { passive: true });
        musicToggleBtn.addEventListener('pointerdown', swallowEvent, { passive: true });
        musicToggleBtn.addEventListener('pointerup', swallowEvent, { passive: true });
        musicToggleBtn.addEventListener('mousedown', swallowEvent);
        musicToggleBtn.addEventListener('mouseup', swallowEvent);

        musicToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isMusicPlaying) {
                userManuallyPaused = true;
                wasPlayingBeforeLeave = false;
                pauseVayCuoiMusic();
            } else {
                userManuallyPaused = false;
                wasPlayingBeforeLeave = true;
                playVayCuoiMusic();
            }
        });
    }

    // -------------------------------------------------------------------------
    // TỰ ĐỘNG DỪNG NHẠC KHI RỜI WEB & TỰ ĐỘNG PHÁT TIẾP KHI QUAY LẠI
    // -------------------------------------------------------------------------
    let isGestureResumeAttached = false;
    function attachOneTimeResumeOnGesture() {
        if (isGestureResumeAttached) return;
        isGestureResumeAttached = true;

        const resumeOnGesture = () => {
            isGestureResumeAttached = false;
            window.removeEventListener('touchstart', resumeOnGesture);
            window.removeEventListener('touchend', resumeOnGesture);
            window.removeEventListener('click', resumeOnGesture);
            window.removeEventListener('scroll', resumeOnGesture);

            if (!userManuallyPaused && (wasPlayingBeforeLeave || hasOpenedEnvelope)) {
                playVayCuoiMusic();
            }
        };

        window.addEventListener('touchstart', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('touchend', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('click', resumeOnGesture, { once: true, passive: true });
        window.addEventListener('scroll', resumeOnGesture, { once: true, passive: true });
    }

    function handleLeaveWeb() {
        // Ghi nhận nếu nhạc đang phát để khi quay lại biết đường phát tiếp
        if (isMusicPlaying || (localAudio && !localAudio.paused && !localAudio.ended)) {
            wasPlayingBeforeLeave = true;
        }
        // Tắt nhạc khi rời web / chuyển tab / ẩn ứng dụng / khóa màn hình
        pauseVayCuoiMusic();
    }

    function handleReturnWeb() {
        // Nếu người dùng đã chủ động bấm nút tròn để tắt nhạc thì giữ nguyên sự yên tĩnh, không ép bật lại
        if (userManuallyPaused) return;

        // Nếu nhạc đang chạy rồi thì không cần gọi lại
        if (localAudio && !localAudio.paused) {
            isMusicPlaying = true;
            if (musicToggleBtn) musicToggleBtn.classList.add('playing');
            return;
        }

        // Nếu thiệp đã mở và trước đó đang phát (hoặc chưa bị tắt tay):
        if (wasPlayingBeforeLeave || (hasOpenedEnvelope && localAudio && localAudio.paused)) {
            wasPlayingBeforeLeave = true;
            playVayCuoiMusic();

            // Nếu trên mobile browser bị chặn autoplay khi resume, lắng nghe cú chạm/vuốt đầu tiên để tiếp tục nhạc ngay lập tức
            setTimeout(() => {
                if (localAudio && localAudio.paused && !userManuallyPaused && (wasPlayingBeforeLeave || hasOpenedEnvelope)) {
                    attachOneTimeResumeOnGesture();
                }
            }, 150);
        }
    }

    // Lắng nghe sự kiện rời web / quay lại web
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            handleLeaveWeb();
        } else {
            handleReturnWeb();
        }
    });

    window.addEventListener('pagehide', () => {
        handleLeaveWeb();
    });

    window.addEventListener('beforeunload', () => {
        handleLeaveWeb();
    });

    window.addEventListener('focus', () => {
        if (!document.hidden) {
            handleReturnWeb();
        }
    });

    // Tiếng chuông lụa phụ trợ khi nơ tuột rơi
    let audioCtx = null;
    function getAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playBowUntieSound() {
        try {
            const ctx = getAudioContext();
            const notes = [440, 554.37, 659.25, 880, 1108.73];
            notes.forEach((freq, idx) => {
                setTimeout(() => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime);
                    gain.gain.setValueAtTime(0.2, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 1.2);
                }, idx * 100);
            });
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // CANVAS: HIỆU ỨNG CÁNH HOA RƠI TỰ NHIÊN & HOA BẮN RA KHI VỪA MỞ THIỆP
    // -------------------------------------------------------------------------
    const canvas = document.getElementById('sparkles-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;

    let width = window.innerWidth;
    let height = window.innerHeight;

    function resizeCanvas() {
        if (!canvas || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
    }
    if (canvas && ctx) {
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }

    // Bảng màu cánh hoa hồng phấn dịu nhẹ đồng bộ theme hồng
    const petalPalettes = [
        { base: '#d98ea4', highlight: '#f8d7e2', shadow: '#a95b73' }, // Hồng phấn cổ điển
        { base: '#e5a3b6', highlight: '#fde6ee', shadow: '#b86d84' }, // Hồng pastel ngọt ngào
        { base: '#c4788e', highlight: '#f2c8d5', shadow: '#964c63' }, // Hồng đất thanh lịch
        { base: '#ebb6c6', highlight: '#fff0f5', shadow: '#c07a90' }  // Hồng cánh sen nhạt
    ];

    // Bảng màu cánh hoa hồng phấn & mẫu đơn ngọt ngào
    const pinkPetalPalettes = [
        { base: '#e598ae', highlight: '#fde0e9', shadow: '#b86c83' },
        { base: '#f0b2c4', highlight: '#ffedf3', shadow: '#c4788e' },
        { base: '#dba0b2', highlight: '#fae3ea', shadow: '#a86177' },
        { base: '#e88ca7', highlight: '#fdd7e3', shadow: '#ab5f76' }
    ];

    // Bảng màu hoa 5 cánh nhỏ xinh (trắng ngọc trai, phớt hồng dịu)
    const blossomTypes = [
        { petal: '#fff7fa', center: '#d89aac' },
        { petal: '#fce6ee', center: '#c4788e' },
        { petal: '#f9dde6', center: '#cf849a' },
        { petal: '#fff0f5', center: '#dc9ab0' }
    ];

    // Bảng màu hạt sáng ngọc trai & hồng phấn nhẹ nhàng
    const sparkleColors = ['#FFFFFF', '#FCE7EE', '#F6CEDC', '#E8AEC1', '#FFF4F8'];

    // RƠI ÍT THÔI: 12 cánh hoa tao nhã, nhẹ nhàng rơi xuyên suốt nền
    const PETAL_COUNT = 12;
    const petals = [];

    class NaturalRosePetal {
        constructor(isInitial = true) {
            this.reset(isInitial);
        }

        reset(isInitial = false) {
            this.x = Math.random() * width;
            this.y = isInitial ? Math.random() * height : -40;
            this.size = Math.random() * 6 + 14; // 14px - 20px vừa vặn tinh tế
            this.speedY = Math.random() * 0.45 + 0.35; // Rơi rất chậm và êm đềm
            this.speedX = (Math.random() - 0.5) * 0.4;

            this.angle = Math.random() * Math.PI * 2;
            this.angularSpeed = (Math.random() - 0.5) * 0.012;

            this.flipAngle = Math.random() * Math.PI * 2;
            this.flipSpeed = Math.random() * 0.016 + 0.008;

            this.swayAngle = Math.random() * Math.PI * 2;
            this.swaySpeed = Math.random() * 0.015 + 0.008;
            this.swayAmp = Math.random() * 1.2 + 0.6;

            this.opacity = Math.random() * 0.25 + 0.7;
            this.palette = petalPalettes[Math.floor(Math.random() * petalPalettes.length)];
        }

        update() {
            this.swayAngle += this.swaySpeed;
            this.flipAngle += this.flipSpeed;
            this.angle += this.angularSpeed;

            this.x += this.speedX + Math.sin(this.swayAngle) * this.swayAmp;
            this.y += this.speedY;

            if (this.y > height + 45 || this.x < -45 || this.x > width + 45) {
                this.reset(false);
            }
        }

        draw() {
            if (!ctx) return;
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);

            const flipScale = Math.cos(this.flipAngle);
            ctx.scale(flipScale, 1);

            const s = this.size;
            ctx.beginPath();
            ctx.moveTo(0, s * 0.45);
            ctx.bezierCurveTo(-s * 0.9, s * 0.15, -s * 0.82, -s * 0.85, 0, -s * 1.05);
            ctx.bezierCurveTo(s * 0.82, -s * 0.85, s * 0.9, s * 0.15, 0, s * 0.45);
            ctx.closePath();

            const grad = ctx.createRadialGradient(-s * 0.15, -s * 0.35, s * 0.05, 0, -s * 0.2, s * 0.9);
            grad.addColorStop(0, this.palette.highlight);
            grad.addColorStop(0.65, this.palette.base);
            grad.addColorStop(1, this.palette.shadow);

            ctx.fillStyle = grad;
            ctx.globalAlpha = this.opacity;
            ctx.shadowColor = 'rgba(150, 76, 99, 0.16)';
            ctx.shadowBlur = 5;
            ctx.shadowOffsetY = 2;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0, s * 0.35);
            ctx.quadraticCurveTo(s * 0.08, -s * 0.25, 0, -s * 0.85);
            ctx.strokeStyle = 'rgba(255, 225, 235, 0.18)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.restore();
        }
    }

    // KHI CHƯA MỞ THIỆP: KHÔNG CÓ CÁNH HOA NÀO HẾT (Mảng rỗng ban đầu)
    let allowBackgroundPetals = false;

    function startBackgroundPetals() {
        allowBackgroundPetals = true;
        petals.length = 0;
        for (let i = 0; i < PETAL_COUNT; i++) {
            petals.push(new NaturalRosePetal(true));
        }
    }

    function clearAllPetals() {
        petals.length = 0;
        burstParticles.length = 0;
        allowBackgroundPetals = false;
        if (ctx) ctx.clearRect(0, 0, width, height);
    }

    // -------------------------------------------------------------------------
    // BẮN HOA HỒNG ĐỎ KHI 2 CÁNH BÌ THƯ BUNG MỞ (CÁNH HOA HỒNG ĐỎ & ĐÓA HOA HỒNG ĐỎ)
    // -------------------------------------------------------------------------
    const burstParticles = [];

    // Bảng màu hoa hồng phấn ngọt ngào khi mở bì thư
    const redRosePalettes = [
        { base: '#d4829a', highlight: '#f7d2de', shadow: '#9e546b' },
        { base: '#e29bb0', highlight: '#fde4ec', shadow: '#b2687e' },
        { base: '#c4788e', highlight: '#f0c5d3', shadow: '#90495f' },
        { base: '#ebb2c3', highlight: '#fff0f5', shadow: '#bc7087' },
        { base: '#cc8097', highlight: '#f5ccd9', shadow: '#9a5067' }
    ];

    function triggerFlowerBurst(x, y, count = 85) {
        if (typeof x !== 'number' || typeof y !== 'number') {
            x = width / 2;
            y = height / 2;
        }

        for (let i = 0; i < count; i++) {
            const isBud = Math.random() < 0.12; // 12% đóa hoa hồng đỏ mini, 88% cánh hoa hồng đỏ
            const type = isBud ? 'red_rose_bud' : 'red_rose_petal';

            // Góc bắn tỏa tròn 360 độ kết hợp lực đẩy hướng lên trên tạo hiệu ứng đài phun hoa hồng đỏ
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 8.5 + 4.5;
            const upwardForce = Math.random() * 4.8 + 2.2;

            const particle = {
                type: type,
                x: x + (Math.random() - 0.5) * 24,
                y: y + (Math.random() - 0.5) * 24,
                vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2.0,
                vy: Math.sin(angle) * speed - upwardForce,
                drag: Math.random() * 0.02 + 0.94, // Ma sát không khí hãm tốc mượt mà
                gravity: Math.random() * 0.04 + 0.07,
                rotAngle: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.09,
                flipAngle: Math.random() * Math.PI * 2,
                flipSpeed: (Math.random() - 0.5) * 0.08,
                curlAngle: Math.random() * Math.PI * 2,
                curlSpeed: (Math.random() - 0.5) * 0.06,
                swayAngle: Math.random() * Math.PI * 2,
                swaySpeed: Math.random() * 0.03 + 0.015,
                swayAmp: Math.random() * 0.9 + 0.4,
                alpha: 1,
                decay: Math.random() * 0.004 + 0.003,
                palette: redRosePalettes[Math.floor(Math.random() * redRosePalettes.length)],
                size: isBud ? (Math.random() * 5 + 10) : (Math.random() * 9 + 15) // Kích thước cánh hoa hồng đỏ 15px - 24px
            };

            burstParticles.push(particle);
        }
    }

    // Gán vào window để có thể gọi mọi lúc hoặc test từ console
    window.triggerFlowerBurst = triggerFlowerBurst;
    window.spawnPetalBurst = triggerFlowerBurst;
    window.spawnGoldBurst = triggerFlowerBurst;
    window.startBackgroundPetals = startBackgroundPetals;
    window.clearAllPetals = clearAllPetals;

    function animateRosePetals() {
        if (!ctx) return;
        ctx.clearRect(0, 0, width, height);

        // 1. Cánh hoa nền rơi liên tục (ban đầu rỗng)
        for (let i = 0; i < petals.length; i++) {
            petals[i].update();
            petals[i].draw();
        }

        // 2. Chùm hoa hồng đỏ bắn ra khi hai cánh bì thư mở
        for (let i = burstParticles.length - 1; i >= 0; i--) {
            const b = burstParticles[i];

            // Vật lý: Ma sát không khí hãm tốc độ bắn ban đầu -> rơi lơ lửng tự nhiên
            b.vx *= b.drag;
            b.vy = b.vy * b.drag + b.gravity;

            b.x += b.vx + Math.sin(b.swayAngle) * b.swayAmp;
            b.y += b.vy;

            b.swayAngle += b.swaySpeed;
            b.rotAngle += b.rotSpeed;
            b.flipAngle += b.flipSpeed;
            b.curlAngle += b.curlSpeed;
            b.alpha -= b.decay;

            if (b.alpha <= 0 || b.y > height + 60 || b.x < -60 || b.x > width + 60) {
                burstParticles.splice(i, 1);
                continue;
            }

            const currentAlpha = Math.max(0, Math.min(1, b.alpha));

            if (b.type === 'red_rose_petal') {
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.rotAngle);

                // Mô phỏng lật cánh hoa hồng đỏ 3D mềm mại
                const flipX = Math.cos(b.flipAngle);
                const curlY = Math.cos(b.curlAngle) * 0.8 + 0.2;
                ctx.scale(flipX, curlY);

                const s = b.size;
                ctx.beginPath();
                ctx.moveTo(0, s * 0.45);
                ctx.bezierCurveTo(-s * 0.92, s * 0.15, -s * 0.84, -s * 0.85, 0, -s * 1.05);
                ctx.bezierCurveTo(s * 0.84, -s * 0.85, s * 0.92, s * 0.15, 0, s * 0.45);
                ctx.closePath();

                const grad = ctx.createRadialGradient(-s * 0.15, -s * 0.35, s * 0.05, 0, -s * 0.2, s * 0.9);
                grad.addColorStop(0, b.palette.highlight);
                grad.addColorStop(0.65, b.palette.base);
                grad.addColorStop(1, b.palette.shadow);

                ctx.fillStyle = grad;
                ctx.globalAlpha = currentAlpha;
                ctx.shadowColor = 'rgba(150, 76, 99, 0.22)';
                ctx.shadowBlur = 5;
                ctx.shadowOffsetY = 2;
                ctx.fill();

                // Gân cánh hoa hồng thanh mảnh
                ctx.beginPath();
                ctx.moveTo(0, s * 0.35);
                ctx.quadraticCurveTo(s * 0.08, -s * 0.25, 0, -s * 0.85);
                ctx.strokeStyle = 'rgba(255, 230, 235, 0.25)';
                ctx.lineWidth = 0.9;
                ctx.stroke();

                ctx.restore();
            } else if (b.type === 'red_rose_bud') {
                // Đóa hoa hồng đỏ mini nhỏ xinh xếp lớp cánh đỏ nhung
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.rotAngle);
                ctx.scale(Math.cos(b.flipAngle), Math.cos(b.curlAngle) * 0.85 + 0.15);
                ctx.globalAlpha = currentAlpha;
                ctx.shadowColor = 'rgba(150, 76, 99, 0.24)';
                ctx.shadowBlur = 5;

                const s = b.size;
                // Vòng cánh hoa ngoài
                for (let k = 0; k < 6; k++) {
                    ctx.save();
                    ctx.rotate((k * Math.PI * 2) / 6);
                    ctx.beginPath();
                    ctx.ellipse(0, -s * 0.6, s * 0.42, s * 0.55, 0, 0, Math.PI * 2);
                    ctx.fillStyle = b.palette.base;
                    ctx.fill();
                    ctx.restore();
                }

                // Vòng cánh hoa trong
                for (let k = 0; k < 5; k++) {
                    ctx.save();
                    ctx.rotate((k * Math.PI * 2) / 5 + 0.35);
                    ctx.beginPath();
                    ctx.ellipse(0, -s * 0.38, s * 0.3, s * 0.42, 0, 0, Math.PI * 2);
                    ctx.fillStyle = b.palette.highlight;
                    ctx.fill();
                    ctx.restore();
                }

                // Tâm nhụy hoa hồng đỏ sẫm
                ctx.beginPath();
                ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
                ctx.fillStyle = b.palette.shadow;
                ctx.fill();

                ctx.restore();
            }
        }

        requestAnimationFrame(animateRosePetals);
    }

    if (canvas && ctx) {
        animateRosePetals();
    }

    // -------------------------------------------------------------------------
    // HỆ THỐNG TỰ ĐỘNG TRƯỢT MƯỢT MÀ XUYÊN SUỐT TRANG THIỆP (ULTRA SMOOTH AUTO-SCROLL)
    // -------------------------------------------------------------------------
    let autoScrollActive = false;
    let autoScrollRafId = null;

    function handleUserInterruptScroll(e) {
        // NẾU NGƯỜI DÙNG BẤM VÀO NÚT BẬT/TẮT NHẠC THÌ KHÔNG DỪNG TỰ SCROLL!
        if (e && e.target) {
            if (typeof e.target.closest === 'function' && e.target.closest('#music-toggle')) {
                return;
            }
            if (e.target.id === 'music-toggle') {
                return;
            }
        }
        stopAutoScroll();
    }

    function stopAutoScroll() {
        if (!autoScrollActive) return;
        autoScrollActive = false;
        if (autoScrollRafId) {
            cancelAnimationFrame(autoScrollRafId);
            autoScrollRafId = null;
        }
        window.removeEventListener('touchstart', handleUserInterruptScroll);
        window.removeEventListener('touchmove', handleUserInterruptScroll);
        window.removeEventListener('pointerdown', handleUserInterruptScroll);
        window.removeEventListener('wheel', handleUserInterruptScroll);
        window.removeEventListener('mousedown', handleUserInterruptScroll);
        window.removeEventListener('keydown', handleUserInterruptScroll);
    }

    function startSmoothAutoScrollAllTheWay() {
        if (autoScrollActive) return;

        autoScrollActive = true;
        let accumulatedY = window.scrollY;
        let lastTime = performance.now();
        const startTime = lastTime;
        const cruiseSpeed = 68; // pixels/giây: Tốc độ trượt chậm rãi, thư thái, siêu mượt và không hề giật
        const accelerationDuration = 1800; // ms: Tăng tốc êm dịu như máy quay điện ảnh

        // Khi người dùng chạm màn hình để cuộn bằng tay, dừng tự trượt (trừ khi chạm vào nút nhạc)
        window.addEventListener('touchstart', handleUserInterruptScroll, { passive: true });
        window.addEventListener('touchmove', handleUserInterruptScroll, { passive: true });
        window.addEventListener('pointerdown', handleUserInterruptScroll, { passive: true });
        window.addEventListener('wheel', handleUserInterruptScroll, { passive: true });
        window.addEventListener('mousedown', handleUserInterruptScroll, { passive: true });
        window.addEventListener('keydown', handleUserInterruptScroll, { passive: true });

        function step(now) {
            if (!autoScrollActive) return;

            const maxScroll = (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight;
            if (maxScroll <= 0 || accumulatedY >= maxScroll - 2) {
                stopAutoScroll();
                return;
            }

            // Nếu người dùng cuộn bằng cách khác làm lệch vị trí quá 50px thì nhường quyền cuộn
            if (Math.abs(window.scrollY - accumulatedY) > 50) {
                stopAutoScroll();
                return;
            }

            const dt = Math.min((now - lastTime) / 1000, 0.04);
            lastTime = now;

            // Ease-in mượt mà lúc bắt đầu
            const elapsed = now - startTime;
            let speedFactor = 1;
            if (elapsed < accelerationDuration) {
                const progress = elapsed / accelerationDuration;
                speedFactor = progress * progress * (3 - 2 * progress);
            }

            // Ease-out dịu êm khi gần chạm đáy trang (350px cuối)
            const distToBottom = maxScroll - accumulatedY;
            if (distToBottom < 350) {
                const endFactor = Math.max(distToBottom / 350, 0.15);
                speedFactor = Math.min(speedFactor, endFactor);
            }

            accumulatedY += cruiseSpeed * speedFactor * dt;

            if (accumulatedY >= maxScroll) {
                accumulatedY = maxScroll;
                window.scrollTo(0, accumulatedY);
                if (typeof updateScrollAnimations === 'function') updateScrollAnimations();
                stopAutoScroll();
                return;
            }

            window.scrollTo(0, accumulatedY);
            if (typeof updateScrollAnimations === 'function') updateScrollAnimations();
            autoScrollRafId = requestAnimationFrame(step);
        }

        autoScrollRafId = requestAnimationFrame(step);
    }

    // -------------------------------------------------------------------------
    // 2. HIỆU ỨNG: BẤM VÀO RỚT NƠ VÀ PLAY NHẠC LIỀN LẬP TỨC
    // -------------------------------------------------------------------------
    const openBtn = document.getElementById('open-btn');
    const gatefoldEnvelope = document.getElementById('gatefold-envelope');
    const ribbonBand = document.getElementById('ribbon-band');
    const envelopeWrapper = document.getElementById('envelope-wrapper');
    const mainContent = document.getElementById('main-content');
    const reopenCardBtn = document.getElementById('reopen-card-btn');

    let openFlapTimer = null;
    let autoTransitionTimer = null;
    let hideEnvelopeTimer = null;
    let autoScrollStartTimer = null;
    let hasTransitioned = false;

    // HÀM RESET VỀ TRẠNG THÁI BAN ĐẦU CHƯA MỞ THIỆP
    // Đảm bảo: Khi mở link rồi sau đó bấm lại link (hoặc reload, hoặc quay lại từ Zalo/Messenger/Safari)
    // thì trang LUÔN HIỆN LẠI TỪ ĐẦU KHÚC CHƯA MỞ THIỆP (bì thư đóng, nơ thắt, nhạc tắt)
    function resetToUnopenedState() {
        if (openFlapTimer) clearTimeout(openFlapTimer);
        if (autoTransitionTimer) clearTimeout(autoTransitionTimer);
        if (hideEnvelopeTimer) clearTimeout(hideEnvelopeTimer);
        if (autoScrollStartTimer) clearTimeout(autoScrollStartTimer);
        stopAutoScroll();

        isOpening = false;
        hasTransitioned = false;
        hasOpenedEnvelope = false;
        userManuallyPaused = false;
        wasPlayingBeforeLeave = false;

        // Vô hiệu hóa tính năng tự động ghi nhớ vị trí scroll cũ của trình duyệt
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        window.scrollTo(0, 0);

        // Khóa cuộn trang khi ở màn hình bì thư
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';

        // Phục hồi bì thư về trạng thái đóng và có nơ thắt ban đầu
        if (envelopeWrapper) {
            envelopeWrapper.style.display = 'flex';
            envelopeWrapper.classList.remove('fade-out');
        }
        if (gatefoldEnvelope) {
            gatefoldEnvelope.classList.remove('open');
        }
        if (openBtn) {
            openBtn.classList.remove('untying', 'falling');
        }
        if (ribbonBand) {
            ribbonBand.classList.remove('untying', 'falling', 'fade');
        }

        const insidePhoto = document.getElementById('envelope-inside-photo');
        if (insidePhoto) insidePhoto.classList.remove('zooming-out');
        const heroCard = document.querySelector('.hero-photo-card');
        if (heroCard) heroCard.classList.remove('zoom-in-from-card');

        // Ẩn nội dung chính bên trong
        if (mainContent) {
            mainContent.classList.remove('visible');
        }

        // Tắt nhạc và reset bài hát về đầu
        pauseVayCuoiMusic();
        if (localAudio) {
            try { localAudio.currentTime = 0; } catch (e) {}
        }

        // Dọn sạch hoa và hiển thị lại canvas
        const sparklesCanvas = document.getElementById('sparkles-canvas');
        if (sparklesCanvas) sparklesCanvas.style.display = 'block';
        if (typeof clearAllPetals === 'function') {
            clearAllPetals();
        } else if (typeof window.clearAllPetals === 'function') {
            window.clearAllPetals();
        }

        // Reset toàn bộ animation scroll các phần tử bên trong
        if (typeof resetAllScrollAnimations === 'function') {
            resetAllScrollAnimations();
        }

        window.scrollTo(0, 0);
    }

    function triggerOpenEnvelope(e) {
        if (e) {
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
        }
        if (isOpening) return;
        isOpening = true;
        hasOpenedEnvelope = true;
        userManuallyPaused = false;
        wasPlayingBeforeLeave = true;

        // 1. PLAY NHẠC LIỀN LẬP TỨC (0ms)!
        playVayCuoiMusic();
        playBowUntieSound();

        // TÍNH TOÁN TỌA ĐỘ VỊ TRÍ ĐỂ BẮN HOA TỎA RA KHI HAI CÁNH BÌ THƯ MỞ
        let burstOriginX = window.innerWidth / 2;
        let burstOriginY = window.innerHeight / 2;
        if (openBtn) {
            const rect = openBtn.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                burstOriginX = rect.left + rect.width / 2;
                burstOriginY = rect.top + rect.height / 2;
            }
        } else if (e && e.clientX) {
            burstOriginX = e.clientX;
            burstOriginY = e.clientY;
        }

        // 2. HIỆU ỨNG THÁO NƠ & THÁO DÂY RUY BĂNG NGANG
        if (openBtn) {
            openBtn.classList.remove('falling');
            openBtn.classList.add('untying');
        }
        if (ribbonBand) {
            ribbonBand.classList.remove('falling', 'fade');
            ribbonBand.classList.add('untying');
        }

        // 3. KHI 2 CÁNH THIỆP ĐƯỢC MỞ RA (300ms): HOA BẮN LIỀN LẬP TỨC THEO YÊU CẦU!
        openFlapTimer = setTimeout(() => {
            if (gatefoldEnvelope) gatefoldEnvelope.classList.add('open');

            // BẬT CANVAS VÀ BẮN LIỀN CHÙM HOA HỒNG ĐỎ RỰC RỠ TỪ TRONG LÒNG THIỆP!
            const sparklesCanvas = document.getElementById('sparkles-canvas');
            if (sparklesCanvas) sparklesCanvas.style.display = 'block';

            if (typeof triggerFlowerBurst === 'function') {
                triggerFlowerBurst(burstOriginX, burstOriginY, 95);
            } else if (typeof window.triggerFlowerBurst === 'function') {
                window.triggerFlowerBurst(burstOriginX, burstOriginY, 95);
            }
        }, 300);

        // 4. TỚI KHÚC HIỆN SAVE THE DATE
        function transitionToSaveTheDate() {
            if (hasTransitioned) return;
            hasTransitioned = true;

            // Mở khóa cuộn trang ngay lập tức để người dùng có thể lướt xem toàn bộ nội dung
            document.body.style.overflow = 'auto';
            document.documentElement.style.overflow = 'auto';

            const insidePhoto = document.getElementById('envelope-inside-photo');
            if (insidePhoto) {
                insidePhoto.classList.add('zooming-out');
            }

            const heroCard = document.querySelector('.hero-photo-card');
            if (heroCard) {
                heroCard.classList.remove('zoom-in-from-card');
                void heroCard.offsetWidth; // Buộc reflow để chạy lại animation mượt mà
                heroCard.classList.add('zoom-in-from-card');
            }

            // Làm mờ êm dịu màn thiệp mở khi Save The Date phóng lớn ra
            if (envelopeWrapper && !envelopeWrapper.classList.contains('fade-out')) {
                envelopeWrapper.classList.add('fade-out');
            }
            if (mainContent) {
                mainContent.classList.add('visible');
            }

            // KHI VÀO BÊN TRONG: HIỆU ỨNG HOA RƠI VẪN CÒN NHƯ CŨ
            burstParticles.length = 0; // Dọn sạch chùm hoa bắn vừa xong
            const sc = document.getElementById('sparkles-canvas');
            if (sc) sc.style.display = 'block';
            if (typeof startBackgroundPetals === 'function') {
                startBackgroundPetals();
            } else if (typeof window.startBackgroundPetals === 'function') {
                window.startBackgroundPetals();
            }

            // CUỘN LÊN ĐỈNH VÀ KÍCH HOẠT HIỂN THỊ SAVE THE DATE
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

            // Các mục chữ của Save The Date xuất hiện chậm rãi, êm ái tuần tự
            setTimeout(() => {
                const stdTitle = document.querySelector('.std-title-lead');
                if (stdTitle) stdTitle.classList.add('in-view');
            }, 250);

            setTimeout(() => {
                const stdNames = document.querySelector('.std-names-container');
                if (stdNames) stdNames.classList.add('in-view');
                const groom = document.querySelector('.std-name-groom');
                if (groom) groom.classList.add('in-view');
                const ampersand = document.querySelector('.std-ampersand-bg');
                if (ampersand) ampersand.classList.add('in-view');
                const bride = document.querySelector('.std-name-bride');
                if (bride) bride.classList.add('in-view');
            }, 450);

            setTimeout(() => {
                const stdBanner = document.querySelector('.hero-date-banner');
                if (stdBanner) stdBanner.classList.add('in-view');
                const stdCountdown = document.querySelector('.hero-countdown-strip');
                if (stdCountdown) stdCountdown.classList.add('in-view');
            }, 650);

            window.scrollTo(0, 0);
            setTimeout(() => {
                if (typeof updateScrollAnimations === 'function') updateScrollAnimations();
            }, 750);

            hideEnvelopeTimer = setTimeout(() => {
                if (envelopeWrapper) {
                    envelopeWrapper.style.display = 'none';
                }
                document.body.style.overflow = 'auto';
                document.documentElement.style.overflow = 'auto';
                if (weddingSwiper && weddingSwiper.autoplay) {
                    weddingSwiper.autoplay.start();
                }

                // TỰ ĐỘNG TRƯỢT MƯỢT MÀ XUYÊN SUỐT HẾT TRANG (CHẬM RÃI, THƯ THÁI, KHÔNG HỀ GIẬT)
                // Chờ người dùng xem trọn vẹn Save The Date đầu tiên rồi bắt đầu tự động cuộn (~3.8s)
                autoScrollStartTimer = setTimeout(() => {
                    startSmoothAutoScrollAllTheWay();
                }, 3800);
            }, 600);
        }

        // Tự động chuyển cảnh: Người dùng ngắm trọn vẹn thiệp mở, nơ rớt, hoa bung nở rực rỡ và ảnh cưới bên trong (4.5s)
        autoTransitionTimer = setTimeout(() => {
            transitionToSaveTheDate();
        }, 4500);
    }

    // Bắt cả touchstart, pointerdown và click để phản hồi tức thì
    if (openBtn) {
        openBtn.addEventListener('pointerdown', triggerOpenEnvelope, { passive: false });
        openBtn.addEventListener('click', triggerOpenEnvelope);
    }
    if (gatefoldEnvelope) {
        gatefoldEnvelope.addEventListener('pointerdown', triggerOpenEnvelope, { passive: false });
        gatefoldEnvelope.addEventListener('click', triggerOpenEnvelope);
    }

    // Nút xem lại hiệu ứng mở thiệp
    if (reopenCardBtn) {
        reopenCardBtn.addEventListener('click', () => {
            resetToUnopenedState();
        });
    }


    // -------------------------------------------------------------------------
    // 2. HIỆU ỨNG CHẠY CHỮ KHI SCROLL (CẢ CHẾ ĐỘ TỰ SCROLL & SCROLL BẰNG TAY)
    // CUỘN TỚI PHẦN NÀO THÌ CHỮ CỦA PHẦN ĐÓ SẼ CHẠY TỨC THÌ, SIÊU MƯỢT VÀ CHÍNH XÁC
    // -------------------------------------------------------------------------
    const ceremonyCard = document.getElementById('ceremony-card');
    const receptionCard = document.getElementById('reception-card');

    let animElementsCache = null;

    function getAnimElements() {
        if (animElementsCache && animElementsCache.length > 0) return animElementsCache;
        animElementsCache = [
            // Mục 1: Save The Date (bao gồm cả khối và từng tên cô dâu chú rể)
            document.querySelector('.std-title-lead'),
            document.querySelector('.std-names-container'),
            document.querySelector('.std-names-container .std-name-groom'),
            document.querySelector('.std-names-container .std-ampersand-bg'),
            document.querySelector('.std-names-container .std-name-bride'),
            document.querySelector('.hero-date-banner'),
            document.querySelector('.hero-countdown-strip'),

            // Mục 2: Lễ Cưới (cả card và từng phần tử bên trong)
            document.getElementById('ceremony-card'),
            document.querySelector('#ceremony-card .min-card-head'),
            document.querySelector('#ceremony-card .min-parents-wrap'),
            document.querySelector('#ceremony-card .parent-col-left'),
            document.querySelector('#ceremony-card .parent-col-right'),
            document.querySelector('#ceremony-card .min-parents-divider'),
            document.querySelector('#ceremony-card .min-announcement'),
            ...document.querySelectorAll('#ceremony-card .scroll-couple-appear'),
            document.querySelector('#ceremony-card .min-ceremony-footer'),

            // Mục 3: Album ảnh cưới
            document.querySelector('.pro-album-section .album-heading-title'),
            document.querySelector('.wedding-album-container'),

            // Mục 4: Tiệc Cưới (cả card và tất cả các mục bên trong)
            document.getElementById('reception-card'),
            ...document.querySelectorAll('.reception-burgundy-card .reception-scroll-item'),

            // Mục 5: Xác nhận tham gia RSVP
            document.querySelector('.rsvp-section .rsvp-card'),

            // Footer
            document.querySelector('.wedding-footer .footer-crest'),
            document.querySelector('.wedding-footer .footer-thank-text'),
            document.querySelector('.wedding-footer .footer-names'),
            document.querySelector('.wedding-footer .footer-date'),
            document.querySelector('.wedding-footer .reopen-card-btn')
        ].flat().filter(Boolean);

        return animElementsCache;
    }

    function resetAllScrollAnimations() {
        const items = getAnimElements();
        items.forEach(el => el.classList.remove('in-view'));
    }

    function updateScrollAnimations() {
        if (!mainContent || !mainContent.classList.contains('visible')) return;

        const vh = window.innerHeight || document.documentElement.clientHeight;
        // Kích hoạt khi lướt tới tầm mắt (~10% từ mép dưới lên) để người xem thấy trọn vẹn hiệu ứng chữ chạy vào
        const triggerBottom = vh * 0.90;
        const isNearTop = window.scrollY <= 60;

        const items = getAnimElements();
        for (let i = 0; i < items.length; i++) {
            const el = items[i];
            const rect = el.getBoundingClientRect();
            const isSaveTheDateEl = el.closest && el.closest('#save-the-date-section');

            // 1. Khi phần tử lướt vào tầm mắt (cả khi cuộn xuống lẫn khi tự cuộn ngược lên đầu bằng tay): KÍCH HOẠT CHẠY CHỮ
            if ((rect.top <= triggerBottom && rect.bottom >= -20) || (isNearTop && isSaveTheDateEl)) {
                if (!el.classList.contains('in-view')) {
                    el.classList.add('in-view');
                }
            }
            // 2. Khi phần tử đã trôi hoàn toàn ra ngoài tầm mắt (> 80px ngoài màn hình):
            // Reset để khi người dùng tự cuộn ngược lại bằng tay thì chữ sẽ chạy lại hiệu ứng sống động
            else if (rect.bottom < -80 || rect.top > vh + 80) {
                el.classList.remove('in-view');
            }
        }
    }

    // Lắng nghe sự kiện scroll tự nhiên của người dùng (touch, chuột, trackpad...)
    window.addEventListener('scroll', updateScrollAnimations, { passive: true });
    window.addEventListener('resize', updateScrollAnimations, { passive: true });

    // Tương tác nghiêng 3D (3D Interactive Tilt) khi di chuột vào thiệp Lễ Cưới
    if (ceremonyCard) {
        let isHoveringCard = false;
        ceremonyCard.addEventListener('mouseenter', () => { isHoveringCard = true; });
        ceremonyCard.addEventListener('mousemove', (e) => {
            if (!isHoveringCard) return;
            const rect = ceremonyCard.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const rotateX = ((y - cy) / cy) * -5;
            const rotateY = ((x - cx) / cx) * 5;
            ceremonyCard.style.transform = `perspective(1400px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.01)`;
        });

        ceremonyCard.addEventListener('mouseleave', () => {
            isHoveringCard = false;
            ceremonyCard.style.transform = '';
        });
    }

    // Tương tác nghiêng 3D (3D Interactive Tilt) khi di chuột vào thiệp Tiệc Cưới
      // -------------------------------------------------------------------------
    // -------------------------------------------------------------------------
    // 3. ALBUM ẢNH CƯỚI 3D COVERFLOW CHUẨN XÁC 100% THEO CHUNGDOI.COM
    // -------------------------------------------------------------------------
    const albumImageUrls = [
        'images/SDN00.jpg',
        'images/SDN04825.jpg',
        'images/SDN04075.jpg',
        'images/SDN04696.jpg',
        'images/SDN02.jpg',
        'images/SDN04982.jpg',
        'images/SDN05001.jpg',
        'images/SDN04682.jpg',
        'images/SDN04466.jpg',
        'images/SDN04751.jpg',
        'images/SDN05020.jpg',
        'images/SDN04009.jpg',
        'images/SDN04884.jpg',
        'images/SDN04810.jpg'
    ];

    const totalAlbumSlides = albumImageUrls.length;
    let currentAlbumIdx = 0;
    let albumAutoplayTimer = null;
    let isAlbumAutoplayPaused = false;
    let resumeAutoplayTimeout = null;

    const albumStage = document.getElementById('album-3d-stage');
    const albumSlides = document.querySelectorAll('.album-3d-slide');
    const prevSlideBtn = document.getElementById('prev-slide');
    const nextSlideBtn = document.getElementById('next-slide');
    const albumPaginationEl = document.getElementById('album-dots-pagination');

    // Khởi tạo các chấm đỏ và thanh pill phân trang
    function initAlbumDots() {
        if (!albumPaginationEl) return;
        albumPaginationEl.innerHTML = '';
        for (let i = 0; i < totalAlbumSlides; i++) {
            const dot = document.createElement('button');
            dot.className = `album-dot ${i === currentAlbumIdx ? 'active' : ''}`;
            dot.setAttribute('type', 'button');
            dot.setAttribute('aria-label', `Xem ảnh ${i + 1}`);
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                goToSlide(i);
                pauseAlbumAutoplayTemporarily();
            });
            albumPaginationEl.appendChild(dot);
        }
    }

    // Cập nhật vị trí thanh pill đỏ theo ảnh đang hiển thị
    function updateAlbumDots() {
        if (!albumPaginationEl) return;
        const dots = albumPaginationEl.querySelectorAll('.album-dot');
        dots.forEach((dot, i) => {
            if (i === currentAlbumIdx) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }

    // Hàm tính toán khoảng cách so le xoay vòng (Exact algorithm from Chungdoi)
    function getSlideOffset(n, activeIndex, total) {
        let diff = n - activeIndex;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;
        return diff;
    }

    // Render phối cảnh 3D & lật ảnh chuẩn 100% Chungdoi.com
    function render3DAlbum() {
        if (!albumSlides || albumSlides.length === 0) return;
        const isMobile = window.innerWidth < 680;

        // Công thức 3D Transform chuẩn xác tuyệt đối của Chungdoi:
        // transform: translateX(60% * i) translateZ(-150px * |i|) rotateY(45deg * i) scale(p)
        const xStep = isMobile ? 55 : 60; // Dịch chuyển 60% chiều rộng mỗi nấc -> gối đầu sâu 40%
        const zStep = isMobile ? 120 : 150; // Chiều sâu 150px
        const rotateStep = isMobile ? 40 : 45; // Góc lật nghiêng 45 độ

        albumSlides.forEach((slide, n) => {
            const i = getSlideOffset(n, currentAlbumIdx, totalAlbumSlides);
            const o = Math.abs(i);
            const isCenter = (i === 0);

            // Công thức scale & độ trong suốt chuẩn Chungdoi:
            // p = Math.max(.7, 1 - .15 * o)
            // u = Math.max(.3, 1 - .25 * o)
            const scale = Math.max(0.68, (1 - 0.15 * o)).toFixed(3);
            const opacity = o > 3 ? 0 : Math.max(0.25, (1 - 0.25 * o)).toFixed(3);
            const zIndex = 100 - o;

            const tx = (xStep * i).toFixed(1);
            const tz = (-zStep * o).toFixed(1);
            const ry = (rotateStep * i).toFixed(1);

            slide.style.transform = `translateX(${tx}%) translateZ(${tz}px) rotateY(${ry}deg) scale(${scale})`;
            slide.style.opacity = opacity;
            slide.style.zIndex = zIndex;
            slide.style.pointerEvents = o > 2 ? 'none' : 'auto';

            if (isCenter) {
                slide.classList.add('is-center');
            } else {
                slide.classList.remove('is-center');
            }
        });

        updateAlbumDots();
    }

    function goToSlide(index) {
        currentAlbumIdx = ((index % totalAlbumSlides) + totalAlbumSlides) % totalAlbumSlides;
        render3DAlbum();
    }

    function nextAlbumSlide() {
        goToSlide(currentAlbumIdx + 1);
    }

    function prevAlbumSlide() {
        goToSlide(currentAlbumIdx - 1);
    }

    function pauseAlbumAutoplayTemporarily() {
        isAlbumAutoplayPaused = true;
        if (resumeAutoplayTimeout) clearTimeout(resumeAutoplayTimeout);
        resumeAutoplayTimeout = setTimeout(() => {
            isAlbumAutoplayPaused = false;
        }, 5000);
    }

    function startAlbumAutoplay() {
        stopAlbumAutoplay();
        albumAutoplayTimer = setInterval(() => {
            if (!isAlbumAutoplayPaused) {
                nextAlbumSlide();
            }
        }, 2800); // 2.8s tự động chuyển ảnh với hiệu ứng lật 1100ms siêu êm ái
    }

    function stopAlbumAutoplay() {
        if (albumAutoplayTimer) {
            clearInterval(albumAutoplayTimer);
            albumAutoplayTimer = null;
        }
    }

    // Tương thích ngược với các hàm gọi weddingSwiper
    let weddingSwiper = {
        autoplay: {
            start: startAlbumAutoplay,
            stop: stopAlbumAutoplay
        }
    };

    // Tương tác chạm, bấm ảnh, điều hướng
    albumSlides.forEach((slide, n) => {
        slide.addEventListener('click', () => {
            const i = getSlideOffset(n, currentAlbumIdx, totalAlbumSlides);
            if (i === 0) {
                // Nhấp vào ảnh trung tâm đang chọn để mở Lightbox phóng to
                openLightbox(n);
            } else {
                // Nhấp vào ảnh kề bên để lật ảnh đó ra giữa
                goToSlide(n);
                pauseAlbumAutoplayTemporarily();
            }
        });
    });

    if (prevSlideBtn) {
        prevSlideBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            prevAlbumSlide();
            pauseAlbumAutoplayTemporarily();
        });
    }

    if (nextSlideBtn) {
        nextSlideBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            nextAlbumSlide();
            pauseAlbumAutoplayTemporarily();
        });
    }

    if (albumStage) {
        let touchStartX = 0;
        let touchStartY = 0;
        albumStage.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        albumStage.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
            if (Math.abs(dx) > 40 && Math.abs(dx) > dy) {
                if (dx < 0) nextAlbumSlide();
                else prevAlbumSlide();
                pauseAlbumAutoplayTemporarily();
            }
        }, { passive: true });

        albumStage.addEventListener('mouseenter', () => {
            isAlbumAutoplayPaused = true;
        });

        albumStage.addEventListener('mouseleave', () => {
            isAlbumAutoplayPaused = false;
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
            prevAlbumSlide();
            pauseAlbumAutoplayTemporarily();
        } else if (e.key === 'ArrowRight') {
            nextAlbumSlide();
            pauseAlbumAutoplayTemporarily();
        }
    });

    // Khởi tạo hiển thị lần đầu và bật tự động chuyển ảnh
    initAlbumDots();
    render3DAlbum();
    startAlbumAutoplay();

    window.addEventListener('resize', () => {
        render3DAlbum();
    });

    // -------------------------------------------------------------------------
    // 4. LIGHTBOX PHÓNG TO ẢNH TOÀN MÀN HÌNH (ĐỒNG BỘ CHUẨN XÁC)
    // -------------------------------------------------------------------------
    const lightboxModal = document.getElementById('lightbox-modal');
    const closeLightboxBtn = document.getElementById('close-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lPrevBtn = document.getElementById('l-prev');
    const lNextBtn = document.getElementById('l-next');
    let lightboxCurrentIndex = 2;

    function openLightbox(index) {
        lightboxCurrentIndex = ((index % albumImageUrls.length) + albumImageUrls.length) % albumImageUrls.length;
        if (lightboxImg) lightboxImg.src = albumImageUrls[lightboxCurrentIndex];
        if (lightboxModal) lightboxModal.classList.add('active');
        if (weddingSwiper && weddingSwiper.autoplay) weddingSwiper.autoplay.stop();
    }

    function closeLightbox() {
        if (lightboxModal) lightboxModal.classList.remove('active');
        if (weddingSwiper && weddingSwiper.autoplay) weddingSwiper.autoplay.start();
    }

    if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closeLightbox);
    if (lightboxModal) {
        lightboxModal.addEventListener('click', (e) => {
            if (e.target === lightboxModal) closeLightbox();
        });
    }

    if (lPrevBtn) {
        lPrevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            lightboxCurrentIndex = (lightboxCurrentIndex - 1 + albumImageUrls.length) % albumImageUrls.length;
            if (lightboxImg) lightboxImg.src = albumImageUrls[lightboxCurrentIndex];
            if (weddingSwiper) weddingSwiper.slideToLoop(lightboxCurrentIndex);
        });
    }

    if (lNextBtn) {
        lNextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            lightboxCurrentIndex = (lightboxCurrentIndex + 1) % albumImageUrls.length;
            if (lightboxImg) lightboxImg.src = albumImageUrls[lightboxCurrentIndex];
            if (weddingSwiper) weddingSwiper.slideToLoop(lightboxCurrentIndex);
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeLightbox();
        if (lightboxModal && lightboxModal.classList.contains('active')) {
            if (e.key === 'ArrowLeft' && lPrevBtn) {
                lPrevBtn.click();
            }
            if (e.key === 'ArrowRight' && lNextBtn) {
                lNextBtn.click();
            }
        }
    });

    // -------------------------------------------------------------------------
    // 5. ĐỒNG HỒ ĐẾM NGƯỢC NGÀY CƯỚI (COUNTDOWN ĐẾN 20.12.2026 LÚC 11:00)
    // -------------------------------------------------------------------------
    const weddingDate = new Date('2026-12-20T11:00:00').getTime();

    function updateCountdown() {
        const now = new Date().getTime();
        const diff = weddingDate - now;

        const daysEl = document.getElementById('days');
        const hoursEl = document.getElementById('hours');
        const minutesEl = document.getElementById('minutes');
        const secondsEl = document.getElementById('seconds');

        const daysInsideEl = document.getElementById('days-inside');
        const hoursInsideEl = document.getElementById('hours-inside');
        const minutesInsideEl = document.getElementById('minutes-inside');
        const secondsInsideEl = document.getElementById('seconds-inside');

        if (diff <= 0) {
            ['00'].forEach(val => {
                if (daysEl) daysEl.textContent = val;
                if (hoursEl) hoursEl.textContent = val;
                if (minutesEl) minutesEl.textContent = val;
                if (secondsEl) secondsEl.textContent = val;
                if (daysInsideEl) daysInsideEl.textContent = val;
                if (hoursInsideEl) hoursInsideEl.textContent = val;
                if (minutesInsideEl) minutesInsideEl.textContent = val;
                if (secondsInsideEl) secondsInsideEl.textContent = val;
            });
            return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        const dStr = String(days).padStart(2, '0');
        const hStr = String(hours).padStart(2, '0');
        const mStr = String(minutes).padStart(2, '0');
        const sStr = String(seconds).padStart(2, '0');

        if (daysEl) daysEl.textContent = dStr;
        if (hoursEl) hoursEl.textContent = hStr;
        if (minutesEl) minutesEl.textContent = mStr;
        if (secondsEl) secondsEl.textContent = sStr;

        if (daysInsideEl) daysInsideEl.textContent = dStr;
        if (hoursInsideEl) hoursInsideEl.textContent = hStr;
        if (minutesInsideEl) minutesInsideEl.textContent = mStr;
        if (secondsInsideEl) secondsInsideEl.textContent = sStr;
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);



    // -------------------------------------------------------------------------
    // 6. SAO CHÉP SỐ TÀI KHOẢN MỪNG CƯỚI (COPY TO CLIPBOARD)
    // -------------------------------------------------------------------------
    const copyBtns = document.querySelectorAll('.pro-copy-btn');
    copyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const textToCopy = btn.getAttribute('data-clipboard');
            if (!textToCopy) return;

            function showCopySuccess() {
                const originalText = btn.textContent;
                btn.textContent = 'Đã chép ✓';
                btn.style.background = '#9e546b';
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = '';
                }, 2000);
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textToCopy).then(showCopySuccess).catch(() => {
                    fallbackCopy(textToCopy, showCopySuccess);
                });
            } else {
                fallbackCopy(textToCopy, showCopySuccess);
            }
        });
    });

    function fallbackCopy(text, callback) {
        const tempInput = document.createElement('input');
        tempInput.value = text;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        try {
            document.execCommand('copy');
            if (callback) callback();
        } catch (err) {
            console.log('Copy error:', err);
        }
        document.body.removeChild(tempInput);
    }

    // -------------------------------------------------------------------------
    // 6.5. XÁC NHẬN THAM GIA (RSVP) & MODAL CONFIRM / THÔNG BÁO THÀNH CÔNG
    // -------------------------------------------------------------------------
    const rsvpBtn = document.getElementById('rsvp-confirm-btn');
    const rsvpModal = document.getElementById('rsvp-modal');
    const closeRsvpBtn = document.getElementById('close-rsvp-btn');
    const closeRsvpBackdrop = document.getElementById('close-rsvp-backdrop');
    const doneRsvpBtn = document.getElementById('done-rsvp-btn');
    const rsvpSuccessBanner = document.getElementById('rsvp-success-banner');
    const rsvpBtnText = document.getElementById('rsvp-btn-text');
    const rsvpBtnIcon = document.getElementById('rsvp-btn-icon');

    // Các phần tử của Modal Xác Nhận (Confirm Popup)
    const rsvpConfirmModal = document.getElementById('rsvp-confirm-modal');
    const closeRsvpConfirmBtn = document.getElementById('close-rsvp-confirm-btn');
    const closeRsvpConfirmBackdrop = document.getElementById('close-rsvp-confirm-backdrop');
    const cancelRsvpConfirmBtn = document.getElementById('cancel-rsvp-confirm-btn');
    const agreeRsvpConfirmBtn = document.getElementById('agree-rsvp-confirm-btn');

    function openRsvpConfirmModal(e) {
        if (e) e.stopPropagation();
        // Nếu đã xác nhận rồi thì tuyệt đối không mở popup confirm nữa
        if (rsvpBtn && (rsvpBtn.disabled || rsvpBtn.classList.contains('is-confirmed'))) {
            return;
        }
        if (rsvpConfirmModal) {
            rsvpConfirmModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeRsvpConfirmModal(e) {
        if (e) e.stopPropagation();
        if (rsvpConfirmModal) {
            rsvpConfirmModal.classList.remove('active');
            if (!rsvpModal || !rsvpModal.classList.contains('active')) {
                document.body.style.overflow = '';
            }
        }
    }

    function openRsvpModal(e) {
        if (e) e.stopPropagation();
        if (rsvpModal) {
            rsvpModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeRsvpModal(e) {
        if (e) e.stopPropagation();
        if (rsvpModal) {
            rsvpModal.classList.remove('active');
            if (!rsvpConfirmModal || !rsvpConfirmModal.classList.contains('active')) {
                document.body.style.overflow = '';
            }
        }
    }

    function getRsvpStorageKey() {
        const slug = (currentGuestName || window.location.pathname || 'default')
            .toLowerCase()
            .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]+/gi, '_')
            .slice(0, 80);
        return `wedding_rsvp_vuquy_${slug}`;
    }

    async function sendFormSubmitDirect(toEmail, ccEmail, formattedName, nowFormatted) {
        const payload = {
            _subject: `Xác Nhận Tham Dự Lễ Vu Quy: ${formattedName}`,
            _cc: ccEmail,
            _captcha: 'false',
            _template: 'table',
            _url: window.location.href,
            'Khách mời': formattedName,
            'Trạng thái': 'Đã bấm XÁC NHẬN THAM GIA',
            'Thời gian xác nhận': nowFormatted,
            'Link thiệp gửi': window.location.href
        };

        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
            method: 'POST',
            referrerPolicy: 'origin',
            keepalive: true,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        const ok = res.ok && data && (data.success === true || data.success === 'true');
        return { ok, status: res.status, data };
    }

    const WEB3FORMS_ACCESS_KEY = '71d5f305-f3a5-499d-a5e5-cc68176e5e75';

    async function sendWeb3FormsDirect(formattedName, nowFormatted) {
        const formData = new FormData();
        formData.append('access_key', WEB3FORMS_ACCESS_KEY);
        formData.append('subject', `Xac Nhan Tham Du Le Vu Quy: ${formattedName}`);
        formData.append('from_name', 'Thiep Cuoi Van Lap & Phuong Trang');
        formData.append('Khach_Moi', formattedName);
        formData.append('Trang_Thai', 'Đã bấm XÁC NHẬN THAM GIA');
        formData.append('Thoi_Gian_Xac_Nhan', nowFormatted);
        formData.append('Link_Thiep_Gui', window.location.href);

        const res = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
                'Accept': 'application/json'
            },
            body: formData
        });
        const data = await res.json().catch(() => null);
        const ok = res.ok && data && data.success === true;
        return { ok, status: res.status, data };
    }

    async function sendRsvpEmailNotification(guestName) {
        const formattedName = guestName || (document.getElementById('rsvp-guest-name')?.textContent) || 'Khách Quý';
        const nowFormatted = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

        // 1. Ưu tiên gửi trực tiếp qua Web3Forms (nhanh, ổn định, hỗ trợ tốt từ trình duyệt)
        try {
            const w3Result = await sendWeb3FormsDirect(formattedName, nowFormatted);
            if (w3Result.ok) {
                console.log('RSVP email notification sent via Web3Forms:', w3Result.data);
                return true;
            }
            console.warn('Web3Forms direct response not successful, falling back to /api/rsvp:', w3Result);
        } catch (err) {
            console.warn('Web3Forms direct failed, falling back to /api/rsvp:', err);
        }

        // 2. Fallback qua API nội bộ /api/rsvp trên Vercel
        if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
            try {
                const apiRes = await fetch('/api/rsvp', {
                    method: 'POST',
                    keepalive: true,
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        guestName: formattedName,
                        time: nowFormatted,
                        invitationUrl: window.location.href
                    })
                });
                if (apiRes.ok) {
                    const apiData = await apiRes.json().catch(() => null);
                    if (apiData && apiData.ok) {
                        console.log('RSVP email notification sent via /api/rsvp:', apiData);
                        return true;
                    }
                    console.warn('RSVP /api/rsvp did not confirm delivery:', apiData);
                }
            } catch (err) {
                console.warn('RSVP /api/rsvp unavailable:', err);
            }
        }

        // 3. Fallback cuối cùng tới FormSubmit (khi FormSubmit hoạt động trở lại)
        const attempts = [
            { to: 'trangnguyen2637@gmail.com', cc: 'lapsport95@gmail.com' },
            { to: 'lapsport95@gmail.com', cc: 'trangnguyen2637@gmail.com' }
        ];
        for (const target of attempts) {
            try {
                const result = await sendFormSubmitDirect(target.to, target.cc, formattedName, nowFormatted);
                if (result.ok) {
                    console.log('RSVP email notification sent directly:', target.to, result.data);
                    return true;
                }
                console.warn('FormSubmit response not successful:', target.to, result);
            } catch (err) {
                console.warn('Could not send RSVP email notification:', target.to, err);
            }
        }
        return false;
    }

    function markRsvpConfirmed(showNotification = true) {
        const rsvpCard = document.querySelector('.rsvp-card');
        if (rsvpCard) {
            rsvpCard.classList.add('is-confirmed');
        }

        const rsvpGreeting = document.getElementById('rsvp-greeting-line');
        const rsvpDesc = document.getElementById('rsvp-description-text');
        if (rsvpGreeting) rsvpGreeting.style.display = 'none';
        if (rsvpDesc) rsvpDesc.style.display = 'none';

        if (rsvpBtn) {
            rsvpBtn.classList.add('is-confirmed');
            rsvpBtn.setAttribute('disabled', 'true');
            rsvpBtn.disabled = true;
            if (rsvpBtnText) rsvpBtnText.textContent = 'ĐÃ XÁC NHẬN THAM GIA';
            if (rsvpBtnIcon) {
                rsvpBtnIcon.innerHTML = '';
                rsvpBtnIcon.style.display = 'none';
            }
        }
        if (rsvpSuccessBanner) {
            rsvpSuccessBanner.style.display = 'block';
        }
        try {
            localStorage.setItem(getRsvpStorageKey(), 'confirmed');
        } catch (e) {}

        if (showNotification) {
            openRsvpModal();
            sendRsvpEmailNotification(currentGuestName);
        }
    }

    // Khởi tạo trạng thái đã lưu trước đó nếu có (theo từng khách mời)
    try {
        if (localStorage.getItem(getRsvpStorageKey()) === 'confirmed') {
            markRsvpConfirmed(false);
        }
    } catch (e) {}

    // Bấm nút Xác Nhận Tham Gia -> Phải hiện popup confirm trước, không cho bấm nếu đã xác nhận
    if (rsvpBtn) {
        rsvpBtn.addEventListener('click', (e) => {
            if (e) e.preventDefault();
            if (rsvpBtn.disabled || rsvpBtn.classList.contains('is-confirmed')) {
                return;
            }
            openRsvpConfirmModal();
        });
    }

    // Khi người dùng bấm đồng ý xác nhận trong popup confirm:
    if (agreeRsvpConfirmBtn) {
        agreeRsvpConfirmBtn.addEventListener('click', (e) => {
            if (e) e.stopPropagation();
            closeRsvpConfirmModal();
            markRsvpConfirmed(true);
        });
    }

    // Đóng popup confirm
    if (cancelRsvpConfirmBtn) cancelRsvpConfirmBtn.addEventListener('click', closeRsvpConfirmModal);
    if (closeRsvpConfirmBtn) closeRsvpConfirmBtn.addEventListener('click', closeRsvpConfirmModal);
    if (closeRsvpConfirmBackdrop) closeRsvpConfirmBackdrop.addEventListener('click', closeRsvpConfirmModal);

    // Đóng popup thành công
    if (closeRsvpBtn) closeRsvpBtn.addEventListener('click', closeRsvpModal);
    if (closeRsvpBackdrop) closeRsvpBackdrop.addEventListener('click', closeRsvpModal);
    if (doneRsvpBtn) doneRsvpBtn.addEventListener('click', closeRsvpModal);

    // Đóng popup bằng phím Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (rsvpConfirmModal && rsvpConfirmModal.classList.contains('active')) {
                closeRsvpConfirmModal();
            } else if (rsvpModal && rsvpModal.classList.contains('active')) {
                closeRsvpModal();
            }
        }
    });

    // -------------------------------------------------------------------------
    // KHỞI ĐẦU TRANG & LẮNG NGHE SỰ KIỆN QUAY LẠI TRANG
    // -------------------------------------------------------------------------
    // Đưa trang về trạng thái chưa mở thiệp ban đầu sau khi tất cả module đã sẵn sàng
    resetToUnopenedState();

    // KHI NGƯỜI DÙNG QUAY LẠI TRANG / PHỤC HỒI TỪ BFCACHE:
    // Nếu thiệp ĐÃ MỞ: tiếp tục phát nhạc và giữ nguyên vị trí xem của khách
    // Nếu thiệp CHƯA MỞ: hiển thị lại trạng thái bì thư ban đầu
    window.addEventListener('pageshow', (event) => {
        if (event && event.persisted) {
            if (!hasOpenedEnvelope) {
                resetToUnopenedState();
            } else {
                handleReturnWeb();
            }
        } else {
            handleReturnWeb();
        }
    });
});



