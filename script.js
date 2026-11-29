// ১ম লাইনে আপনার Google Apps Script Web App URL বসান
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx4dWtqi4aWk6_excmEN5oLb7_1mJTRqFNSEH6NbsfOnhYInCBelidUAyW0ajX8aI8V/exec";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
let allDonors = [];

function isGroupPage() {
    return document.body?.dataset?.page === "blood-group";
}

function toBanglaNumber(num) {
    const banglaDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return String(num).replace(/\d/g, d => banglaDigits[d]);
}

function toEnglishDigits(str) {
    const banglaDigits = "০১২৩৪৫৬৭৮৯";
    return String(str || "").replace(/[০-৯]/g, d => banglaDigits.indexOf(d));
}

function normalizePhoneForCall(rawPhone) {
    const english = toEnglishDigits(rawPhone);
    const digitsOnly = english.replace(/\D/g, "");
    if (!digitsOnly) return "";
    if (digitsOnly.startsWith("880")) return `+${digitsOnly}`;
    if (digitsOnly.startsWith("01") && digitsOnly.length === 11) return `+88${digitsOnly}`;
    return english.startsWith("+") ? `+${digitsOnly}` : digitsOnly;
}

function normalizePhoneForWhatsapp(rawPhone) {
    const digitsOnly = toEnglishDigits(rawPhone).replace(/\D/g, "");
    if (!digitsOnly) return "";
    if (digitsOnly.startsWith("880")) return digitsOnly;
    if (digitsOnly.startsWith("01") && digitsOnly.length === 11) return `88${digitsOnly}`;
    if (digitsOnly.startsWith("1") && digitsOnly.length === 10) return `880${digitsOnly}`;
    return digitsOnly;
}

function toggleMenu() {
    const nav = document.getElementById("navLinks");
    if (nav) nav.classList.toggle("active");
}

function closeMobileMenu() {
    const nav = document.getElementById("navLinks");
    if (nav) nav.classList.remove("active");
}

function initNavbarScroll() {
    const navbar = document.getElementById("navbar");
    if (!navbar) return;

    const onScroll = () => {
        navbar.classList.toggle("scrolled", window.scrollY > 12);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
}

function initScrollAnimations() {
    const elements = document.querySelectorAll(".fade-up");
    if (!("IntersectionObserver" in window)) {
        elements.forEach(el => el.classList.add("visible"));
        return;
    }

    const observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );

    elements.forEach(el => observer.observe(el));
}

function getSelectedGroupFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const blood = params.get("blood");
    return BLOOD_GROUPS.includes(blood) ? blood : null;
}

async function initPageData() {
    const hasStats = document.getElementById("totalDonorsCount");
    const hasGroupGrid = document.getElementById("bloodGroupGrid");
    const hasDonorGrid = document.getElementById("donorGrid");

    if (!hasStats && !hasGroupGrid && !hasDonorGrid) return;

    if (!SCRIPT_URL || SCRIPT_URL.includes("WEB_APP_URL_এখানে_বসান")) {
        if (hasDonorGrid) {
            hasDonorGrid.innerHTML = `<div class="empty-box">script.js ফাইলে Google Apps Script URL বসানো হয়নি।</div>`;
        }
        return;
    }

    try {
        const res = await fetch(SCRIPT_URL);
        const data = await res.json();
        allDonors = Array.isArray(data) ? data : [];

        if (hasStats) updateStats();
        if (hasGroupGrid) renderBloodGroupCards();
        if (hasDonorGrid && isGroupPage()) renderGroupPageDonors();
    } catch (err) {
        console.error(err);
        if (hasDonorGrid) {
            hasDonorGrid.innerHTML = `<div class="empty-box">ডোনার তালিকা লোড করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।</div>`;
        }
    }
}

function updateStats() {
    const totalEl = document.getElementById("totalDonorsCount");
    const jatEl = document.getElementById("jatrabariCount");
    const demraEl = document.getElementById("demraCount");

    const jatrabariCount = allDonors.filter(d => (d.upazila || "").trim() === "যাত্রাবাড়ী").length;
    const demraCount = allDonors.filter(d => (d.upazila || "").trim() === "ডেমরা").length;

    if (totalEl) totalEl.textContent = `${toBanglaNumber(allDonors.length)} জন`;
    if (jatEl) jatEl.textContent = `${toBanglaNumber(jatrabariCount)} জন ডোনার`;
    if (demraEl) demraEl.textContent = `${toBanglaNumber(demraCount)} জন ডোনার`;
}

function renderBloodGroupCards() {
    const container = document.getElementById("bloodGroupGrid");
    if (!container) return;

    container.innerHTML = "";

    BLOOD_GROUPS.forEach((group, index) => {
        const count = allDonors.filter(d => d.blood === group).length;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "blood-card fade-up visible";
        card.style.transitionDelay = `${index * 40}ms`;
        card.innerHTML = `
            <div class="blood-card-top">
                <div class="blood-symbol">${group}</div>
                <span class="blood-arrow">→</span>
            </div>
            <strong>${toBanglaNumber(count)} জন ডোনার</strong>
            <span class="sub-label">ক্লিক করে এই গ্রুপের ডোনার খুঁজুন</span>
        `;
        card.onclick = () => {
            window.location.href = `group.html?blood=${encodeURIComponent(group)}`;
        };
        container.appendChild(card);
    });
}

function renderGroupPageDonors() {
    const grid = document.getElementById("donorGrid");
    if (!grid) return;

    const group = getSelectedGroupFromUrl();
    const badgeEl = document.getElementById("groupBadgeBig");
    const headingEl = document.getElementById("groupHeading");
    const subtextEl = document.getElementById("groupSubtext");
    const titleEl = document.getElementById("groupPageTitle");

    if (!group) {
        if (badgeEl) badgeEl.textContent = "—";
        if (headingEl) headingEl.textContent = "ব্লাড গ্রুপ নির্বাচন করা হয়নি";
        if (subtextEl) subtextEl.textContent = "মূল পেইজের লাইভ পরিসংখ্যান থেকে যেকোনো একটি ব্লাড গ্রুপে ক্লিক করুন।";
        grid.innerHTML = `<div class="empty-box">কোনো বৈধ ব্লাড গ্রুপ পাওয়া যায়নি। <a href="index.html#groups-section">ব্লাড গ্রুপ নির্বাচন করুন</a>।</div>`;
        return;
    }

    const groupDonors = allDonors.filter(d => d.blood === group);

    if (titleEl) titleEl.textContent = `${group} রক্তদাতা (${toBanglaNumber(groupDonors.length)} জন) | JD Blood Bank`;
    if (badgeEl) badgeEl.textContent = group;
    if (headingEl) headingEl.textContent = `${group} গ্রুপের নিবন্ধিত রক্তদাতা (${toBanglaNumber(groupDonors.length)} জন)`;
    if (subtextEl) subtextEl.textContent = `যাত্রাবাড়ী ও ডেমরা এলাকায় ${group} রক্তের গ্রুপের সকল নিবন্ধিত ডোনার নিচে দেখানো হলো।`;

    if (!groupDonors.length) {
        grid.innerHTML = `<div class="empty-box">এই মুহূর্তে ${escapeHtml(group)} গ্রুপের কোনো ডোনার নিবন্ধিত নেই।</div>`;
        return;
    }

    grid.innerHTML = "";
    groupDonors.forEach((donor, index) => {
        const card = document.createElement("div");
        card.className = "donor-card fade-up visible";
        card.style.transitionDelay = `${index * 45}ms`;
        card.innerHTML = `
            <div class="donor-card-top">
                <div>
                    <div class="donor-name">${escapeHtml(donor.name)}</div>
                    <div class="donor-area-line">📍 ${escapeHtml(donor.upazila || "")} (${escapeHtml(donor.presentAddress || "")})</div>
                </div>
                <span class="blood-badge">${escapeHtml(donor.blood)}</span>
            </div>
            <div class="donor-card-footer">
                <span>বিস্তারিত ও নম্বর দেখতে ক্লিক করুন</span>
                <span>→</span>
            </div>
        `;
        card.onclick = () => openDonorModal(donor);
        grid.appendChild(card);
    });
}

function openDonorModal(donor) {
    const modal = document.getElementById("donorModal");
    if (!modal) return;

    const rawPhone = String(donor.phone || "").trim();
    const callPhone = normalizePhoneForCall(rawPhone);
    const waPhone = normalizePhoneForWhatsapp(rawPhone);

    document.getElementById("modalBlood").textContent = donor.blood || "";
    document.getElementById("modalName").textContent = donor.name || "";
    document.getElementById("modalUpazilaArea").textContent = `${donor.upazila || ""} • ${donor.presentAddress || ""}`;

    const phoneLink = document.getElementById("modalPhoneLink");
    if (phoneLink) {
        phoneLink.textContent = rawPhone || "নম্বর নেই";
        phoneLink.href = callPhone ? `tel:${callPhone}` : "#";
    }

    document.getElementById("modalGender").textContent = donor.gender || "";
    document.getElementById("modalUpazila").textContent = donor.upazila || "";
    document.getElementById("modalPresent").textContent = donor.presentAddress || "";
    document.getElementById("modalPermanent").textContent = donor.permanentAddress || "";
    document.getElementById("modalAvailability").textContent = donor.availability || "";

    const callBtn = document.getElementById("modalCallBtn");
    if (callBtn) {
        callBtn.href = callPhone ? `tel:${callPhone}` : "#";
    }

    const whatsappBtn = document.getElementById("modalWhatsappBtn");
    if (whatsappBtn) {
        if (waPhone) {
            const msg = encodeURIComponent(
                `আসসালামু আলাইকুম ${donor.name || ""} ভাই/আপু, JD Blood Bank থেকে বলছি। জরুরি প্রয়োজনে ${donor.blood || ""} রক্তের ডোনার খুঁজছি। আপনি কি এখন রক্ত দিতে পারবেন?`
            );
            whatsappBtn.href = `https://wa.me/${waPhone}?text=${msg}`;
            whatsappBtn.style.pointerEvents = "auto";
            whatsappBtn.style.opacity = "1";
        } else {
            whatsappBtn.href = "#";
            whatsappBtn.style.pointerEvents = "none";
            whatsappBtn.style.opacity = "0.5";
        }
    }

    modal.classList.add("open");
}

function closeModal() {
    const modal = document.getElementById("donorModal");
    if (modal) modal.classList.remove("open");
}

function closeModalOutside(event) {
    if (event.target.id === "donorModal") {
        closeModal();
    }
}

function initRegisterForm() {
    const form = document.getElementById("registerForm");
    if (!form) return;

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const submitBtn = document.getElementById("submitBtn");
        const phoneInput = document.getElementById("phone").value.trim();

        if (!SCRIPT_URL || SCRIPT_URL.includes("WEB_APP_URL_এখানে_বসান")) {
            alert("script.js ফাইলে Google Apps Script URL বসানো হয়নি।");
            return;
        }

        const payload = {
            name: document.getElementById("name").value.trim(),
            phone: phoneInput,
            blood: document.getElementById("blood").value,
            gender: document.getElementById("gender").value,
            upazila: document.getElementById("upazila").value,
            permanentAddress: document.getElementById("permanentAddress").value.trim(),
            presentAddress: document.getElementById("presentAddress").value.trim(),
            availability: document.getElementById("availability").value.trim()
        };

        submitBtn.disabled = true;
        submitBtn.textContent = "তথ্য যাচাই ও সংরক্ষণ হচ্ছে...";

        try {
            const response = await fetch(SCRIPT_URL, {
                method: "POST",
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.status === "duplicate") {
                alert("এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একবার নিবন্ধন করা হয়েছে। এক নম্বরে একবারই নিবন্ধন করা যাবে।");
                submitBtn.disabled = false;
                submitBtn.textContent = "নিবন্ধন সম্পন্ন করুন";
                return;
            }

            if (result.status === "success") {
                window.location.href = "thank-you.html";
            } else {
                alert(result.message || "নিবন্ধন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।");
                submitBtn.disabled = false;
                submitBtn.textContent = "নিবন্ধন সম্পন্ন করুন";
            }
        } catch (error) {
            console.error(error);
            alert("সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। আপনার Google Script URL ঠিক আছে কি না দেখুন।");
            submitBtn.disabled = false;
            submitBtn.textContent = "নিবন্ধন সম্পন্ন করুন";
        }
    });
}

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
    initNavbarScroll();
    initScrollAnimations();
    initPageData();
    initRegisterForm();
});