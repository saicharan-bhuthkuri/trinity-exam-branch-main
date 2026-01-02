document.addEventListener('DOMContentLoaded', () => {
    // Logic for Hall Ticket Page
    // Check for the hall ticket form
    if (document.getElementById('hallTicketForm')) {
        initHallTicketPage();
    }

    // Logic for View Hall Ticket Page
    // Check for the PDF viewer element
    if (document.getElementById('pdfViewer')) {
        initViewHallTicketPage();
    }
});

function initHallTicketPage() {
    const htForm = document.getElementById('hallTicketForm');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalCloseIcon = document.getElementById('modalCloseIcon');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    const modalIcon = document.getElementById('modalIcon');
    const captchaDisplay = document.getElementById('captchaDisplay');
    const refreshCaptchaBtn = document.getElementById('refreshCaptcha');

    // Captcha State
    let currentCaptcha = '';

    function generateCaptcha() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijklmnopqrstuvwxyz'; // No I, 1, 0, O
        let result = '';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        currentCaptcha = result;
        if (captchaDisplay) captchaDisplay.textContent = result;
    }

    // Initialize Captcha
    generateCaptcha();
    if (refreshCaptchaBtn) {
        refreshCaptchaBtn.addEventListener('click', generateCaptcha);
    }

    // Modal Helper
    function showModal(title, message, icon = '⚠️') {
        if (modalTitle) modalTitle.textContent = title;
        if (modalMessage) modalMessage.innerHTML = message;
        if (modalIcon) modalIcon.textContent = icon;
        if (modalOverlay) modalOverlay.classList.add('active');
    }

    function closeModal() {
        if (modalOverlay) modalOverlay.classList.remove('active');
    }

    if (modalCloseIcon) modalCloseIcon.addEventListener('click', closeModal);
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeModal();
        });
    }

    if (htForm) {
        htForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const examSeries = document.getElementById('examSeries').value;
            const htNo = document.getElementById('hallTicket').value.trim().toUpperCase();
            const captchaInput = document.getElementById('captchaInput').value.trim(); // Removed toUpperCase to allow mixed case

            // Validation
            if (!examSeries) {
                showModal("Missing Details", "Please select an **Examination Series**.", "📝");
                return;
            }
            if (!htNo) {
                showModal("Missing Details", "Please enter your **Hall Ticket Number**.", "📝");
                return;
            }
            if (!captchaInput) {
                showModal("Missing Details", "Please enter the **Security Code**.", "🔒");
                return;
            }
            if (captchaInput.toLowerCase() !== currentCaptcha.toLowerCase()) {
                showModal("Invalid Captcha", "The security code is incorrect. Please try again.", "❌");
                generateCaptcha(); // Refresh on error
                document.getElementById('captchaInput').value = '';
                return;
            }

            const submitBtn = htForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Verifying...";
            submitBtn.disabled = true;

            // Map Exam Series to Folder Name (Branch)
            // BTech1-1_CSE -> CSE
            let branchFolder = "";
            let subFolder = "Regular"; // Defaulting to Regular for now as per file structure

            if (examSeries.includes("CSE")) branchFolder = "CSE"; // Covers CSE and CSE(AIML) if logic matches
            if (examSeries === "BTech1-1_CSE") branchFolder = "CSE";
            if (examSeries === "BTech1-1_EEE") branchFolder = "EEE";
            if (examSeries === "BTech1-1_AIML") branchFolder = "AIML"; // Assuming folder AIML exists
            if (examSeries === "BTech1-1_ECE") branchFolder = "ECE";
            if (examSeries === "BTech1-1_CSM") branchFolder = "CSE(AIML)"; // Assuming this mapping based on 'CSM' common usage or folder check. 
            // Wait, I saw 'CSE(AIML)' folder. CSM implies CSE(AI&ML) usually.
            // Let's refine based on the folders i saw: AIML, CSE, CSE(AIML), ECE, EEE.
            // And options were: CSE, EEE, AIML, ECE, CSM.
            // So CSM likely -> CSE(AIML) or AIML. 
            // Better map strictly:
            const seriesMap = {
                "BTech1-1_CSE": "CSE",
                "BTech1-1_EEE": "EEE",
                "BTech1-1_AIML": "AIML",
                "BTech1-1_ECE": "ECE",
                "BTech1-1_CSM": "CSE(AIML)"
            };
            branchFolder = seriesMap[examSeries];

            if (!branchFolder) {
                showModal("System Error", "Invalid Configuration for this Branch.", "⚠️");
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                return;
            }

            // Construct PDF Path
            const pdfPath = `data/halltickets/Btech 1-1/${branchFolder}/${subFolder}/${htNo}.pdf`;

            // Verify if File Exists
            fetch(pdfPath, { method: 'HEAD' })
                .then(response => {
                    if (response.ok) {
                        // Success - Store Data
                        localStorage.setItem('studentHallTicket', JSON.stringify({
                            htNo: htNo,
                            examSeries: examSeries,
                            pdfUrl: pdfPath // Store raw path
                        }));
                        window.location.href = 'view_hallticket.html';
                    } else {
                        showModal("Not Found", `
                            <div style="text-align: center;">
                                <p>Hall Ticket not found for <strong>${htNo}</strong>.</p>
                                <p style="font-size: 0.9em; color: #666;">Please check the Number and selected Branch.</p>
                            </div>
                        `, "❌");
                        generateCaptcha();
                        document.getElementById('captchaInput').value = '';
                    }
                })
                .catch(err => {
                    console.error(err);
                    showModal("Network Error", "Unable to verify hall ticket. Please try again.", "⚠️");
                })
                .finally(() => {
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                });
        });
    }
}

function initViewHallTicketPage() {
    const savedData = localStorage.getItem('studentHallTicket');
    if (!savedData) {
        window.location.href = 'halltickets.html';
        return;
    }

    const { htNo, pdfUrl } = JSON.parse(savedData);
    const pdfViewer = document.getElementById('pdfViewer');
    const downloadBtn = document.getElementById('downloadBtn');
    const loadingText = document.getElementById('loadingText');
    const mobileFallback = document.getElementById('mobileFallback');

    if (pdfUrl) {
        // Set Embed Source with View Parameters to remove extra space
        // #view=FitH forces the PDF to fit the width of the container
        // #toolbar=0 hides the toolbar (optional, keeps it clean) -> keeping toolbar for printing
        if (pdfViewer) {
            pdfViewer.src = `${pdfUrl}#view=FitH`;
            pdfViewer.onload = () => {
                loadingText.style.display = 'none';
                pdfViewer.style.display = 'block';
            };
            // Fallback for immediate display change
            setTimeout(() => {
                loadingText.style.display = 'none';
                pdfViewer.style.display = 'block';
            }, 500);
        }

        // Set Download Link
        if (downloadBtn) {
            downloadBtn.href = pdfUrl;
            downloadBtn.setAttribute('download', `${htNo}_HallTicket.pdf`);
        }

        // Show mobile fallback message
        if (window.innerWidth < 768 && mobileFallback) {
            mobileFallback.style.display = 'block';
        }

    } else {
        alert("Error loading Hall Ticket file.");
        window.location.href = 'halltickets.html';
    }
}
