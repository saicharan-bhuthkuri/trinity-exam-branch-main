document.addEventListener('DOMContentLoaded', () => {
    // Shared functionality
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navItems = document.querySelectorAll('.nav-links a');

    navItems.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        }
    });

    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            hamburger.classList.toggle('active');
        });

        navItems.forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 968) {
                    navLinks.classList.remove('active');
                    hamburger.classList.remove('active');
                }
            });
        });
    }

    const yearSpan = document.getElementById('year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // Logic for Result Search Page (check_result.html)
    if (currentPath === 'check_result.html' || currentPath === 'results.html') {
        // Keeping 'results.html' just in case, but primary is check_result.html
        if (document.getElementById('resultForm')) {
            initSearchPage();
        }
    }

    // Logic for View Result Page (view_result.html)
    if (currentPath === 'view_result.html') {
        initViewResultPage();
    }

    // Logic for Hall Ticket Page
    if (currentPath === 'halltickets.html') {
        initHallTicketPage();
    }

    // Logic for View Hall Ticket Page
    if (currentPath === 'view_hallticket.html') {
        initViewHallTicketPage();
    }
});

function initSearchPage() {
    const resultForm = document.getElementById('resultForm');
    const modalOverlay = document.getElementById('modalOverlay'); // Keeping for error modals if needed, or remove if not used
    const modalCloseIcon = document.getElementById('modalCloseIcon');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    const modalIcon = document.getElementById('modalIcon');
    const captchaInput = document.getElementById('captchaInput');
    const captchaDisplay = document.getElementById('captchaDisplay');
    const captchaError = document.getElementById('captchaError');
    const refreshCaptchaBtn = document.getElementById('refreshCaptcha');

    // Flatpickr Initialization
    flatpickr("#dob", {
        dateFormat: "Y-m-d", // Value sent to server/JS (e.g., 2003-05-15)
        altInput: true,
        altFormat: "d-m-Y", // User sees: 15-05-2003
        allowInput: true,
        disableMobile: "true"
    });

    // Captcha Logic
    let currentCaptcha = "";
    function generateCaptcha() {
        // Excluded ambiguous characters: 0, O, I, l, 1
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
        let captured = "";
        for (let i = 0; i < 6; i++) {
            captured += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        currentCaptcha = captured;
        if (captchaDisplay) {
            captchaDisplay.textContent = currentCaptcha;
        }
        if (captchaError) captchaError.style.display = 'none'; // Hide error on regenerate
        if (captchaInput) captchaInput.value = ''; // Clear input on regenerate
    }

    generateCaptcha();

    if (refreshCaptchaBtn) {
        refreshCaptchaBtn.addEventListener('click', generateCaptcha);
    }

    if (captchaInput) {
        captchaInput.addEventListener('input', () => {
            if (captchaError) captchaError.style.display = 'none';
        });
    }

    // Modal Close Logic (retained for error messages)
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

    if (resultForm) {
        resultForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const htNoInput = document.getElementById('hallTicket');
            const dobInput = document.getElementById('dob');

            const htNo = htNoInput.value.trim();
            const dob = dobInput.value; // Expect YYYY-MM-DD from flatpickr or native input
            const enteredCaptcha = captchaInput.value.trim();

            console.log("Attempting Search:", { htNo, dob, enteredCaptcha, currentCaptcha });

            const examSeries = document.getElementById('examSeries').value;

            if (enteredCaptcha.toLowerCase() !== currentCaptcha.toLowerCase()) {
                console.warn("Captcha Mismatch");
                captchaError.style.display = 'block';
                captchaError.textContent = "Incorrect security code. Please try again.";
                generateCaptcha();
                return;
            }

            if (!examSeries) {
                alert("Please select an Examination Series.");
                return;
            }

            if (htNo && dob) {
                // Show loading state
                const submitBtn = resultForm.querySelector('button[type="submit"]');
                const originalBtnText = submitBtn.textContent;
                submitBtn.textContent = "Searching...";
                submitBtn.disabled = true;

                fetch(`data/results/${examSeries}.json`)
                    .then(response => {
                        if (!response.ok) throw new Error("Network response was not ok");
                        return response.json();
                    })
                    .then(studentDatabase => {
                        console.log("Database Loaded", Object.keys(studentDatabase));
                        const student = studentDatabase[htNo];

                        console.log("Student Match Attempt:", { queryHtNo: htNo, queryDob: dob, found: !!student });

                        if (student) {
                            console.log("DOB Check:", { stored: student.dob, entered: dob });
                        }

                        if (student && student.dob === dob) {
                            // Valid Student Found -> Save to LocalStorage and Redirect
                            localStorage.setItem('studentResult', JSON.stringify({
                                student: student,
                                htNo: htNo
                            }));
                            console.log("Redirecting to view_result.html");
                            window.location.href = 'view_result.html';
                        } else {
                            // No Match -> Show Error Modal
                            console.warn("No match found for HT + DOB combination");
                            modalTitle.textContent = "No Record Found";
                            modalMessage.innerHTML = `
                                <div style="text-align: center;">
                                    <p>Invalid Hall Ticket Number or Date of Birth.</p>
                                    <p style="font-size: 0.9em; color: #666;">Please check: <strong>${htNo}</strong> and <strong>${dob}</strong></p>
                                </div>`;
                            modalIcon.textContent = "⚠️";
                            if (modalOverlay) modalOverlay.classList.add('active');
                            generateCaptcha(); // Refresh captcha on failure
                        }
                    })
                    .catch(error => {
                        console.error('Error fetching results:', error);
                        modalTitle.textContent = "System Error";
                        modalMessage.textContent = "Unable to load results database. Please ensure 'data/results.json' exists.";
                        modalIcon.textContent = "⚠️";
                        if (modalOverlay) modalOverlay.classList.add('active');
                    })
                    .finally(() => {
                        submitBtn.textContent = originalBtnText;
                        submitBtn.disabled = false;
                    });
            } else {
                console.warn("Missing Inputs");
            }
        });
    }
}

function initViewResultPage() {
    // Check if we are on the view_result page with the memo structure
    const studentNameEl = document.getElementById('studentName');

    if (!studentNameEl) return; // Exit if not on the correct page structure

    const savedData = localStorage.getItem('studentResult');

    if (!savedData) {
        window.location.href = 'results.html';
        return;
    }

    const { student, htNo } = JSON.parse(savedData);

    // Populate Student Details
    if (studentNameEl) studentNameEl.textContent = student.name;
    if (document.getElementById('studentHtNo')) document.getElementById('studentHtNo').textContent = htNo;
    if (document.getElementById('studentRegNo')) document.getElementById('studentRegNo').textContent = "TCET/" + htNo;
    if (document.getElementById('studentBranch')) document.getElementById('studentBranch').textContent = student.branch;
    // Regulation is not in JSON, defaulting to R21 or using static if preferred. 
    // If student.regulation exists use it, otherwise keep default.

    // Populate Marks Table
    const tableBody = document.getElementById('marksTableBody');
    if (tableBody && student.subjects) {
        tableBody.innerHTML = ''; // Clear static content

        let totalCredits = 0;
        let totalSubjects = 0;

        student.subjects.forEach((sub, index) => {
            const row = document.createElement('tr');
            // Mapping JSON fields to Table Columns: Sl.No, Code, Name, Credits, Grade, Result
            // Note: JSON has Internal/Total? No, checking JSON..
            // JSON has: code, name, grade, credits, status.
            // It DOES NOT have Internal/External marks.
            // We need to adjust the table columns accordingly or mock them if strict valid format required.
            // The JSON structure in data/results.json shows: code, name, grade, credits, status.
            // The View Result HTML table I just updated has: Sl.No, Code, Name, Credits, Grade, Result.

            row.innerHTML = `
                <td>${index + 1}.</td>
                <td>${sub.code}</td>
                <td class="subject-name">${sub.name}</td>
                <td>${sub.credits}</td>
                <td>${sub.grade}</td>
                <td style="font-weight: bold; color: ${sub.status === 'PASS' ? 'green' : 'red'}">${sub.status}</td>
            `;
            tableBody.appendChild(row);

            if (sub.status === 'PASS') {
                totalCredits += parseInt(sub.credits) || 0;
            }
            totalSubjects++;
        });

        // Update Summary
        if (document.getElementById('totalSubjects')) document.getElementById('totalSubjects').textContent = totalSubjects;
        if (document.getElementById('totalCredits')) document.getElementById('totalCredits').textContent = totalCredits;
        if (document.getElementById('sgpa')) document.getElementById('sgpa').textContent = student.gpa;

        const finalResultEl = document.getElementById('finalResult');
        if (finalResultEl) {
            finalResultEl.textContent = student.status;
            finalResultEl.style.color = student.status === 'PASSED' || student.status === 'PASS' ? 'green' : 'red';
        }
    }
}

async function generateMemoPDF(student, htNo) {
    const { jsPDF, GState } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPos = 20; // Top margin

    // 0. Watermark (Background)
    const watermarkData = await getBase64ImageFromUrl('images/logo.jpg');
    if (watermarkData) {
        const wWidth = 120;
        const wHeight = 120;
        const wX = (pageWidth - wWidth) / 2;
        const wY = (pageHeight - wHeight) / 2;

        try {
            if (GState) {
                // If GState is available on the window.jspdf object (sometimes mixed exports)
                // Use doc.setGState if GState constructor works.
                // In jspdf.umd.min.js, it's often exposed differently,
                // but standard usage is:
                doc.setGState(new GState({ opacity: 0.08 }));
                doc.addImage(watermarkData, 'JPEG', wX, wY, wWidth, wHeight);
                doc.restoreGraphicsState();
            } else {
                // Fallback: Check if GState is available on doc directly (older versions) or window
                // Since we are using UMD from CDN, GState should be exported.
                // If not, we skip opacity and just don't show it to avoid ruining text, 
                // OR we show it fully if it's light enough? No, logo is dark.
                // We will skip if no GState to be safe.
                console.log("Watermark skipped: GState not found");
            }
        } catch (e) {
            console.warn("Watermark opacity failed", e);
        }
    }

    // 1. Header Image
    const imgData = await getBase64ImageFromUrl('images/trinity_header.jpg');

    if (imgData) {
        const headerWidth = pageWidth;
        const headerHeight = 35;
        doc.addImage(imgData, 'JPEG', 0, 10, headerWidth, headerHeight); // 10mm padding from top edge
        yPos = 10 + headerHeight + 10; // Update Y position
    } else {
        // Fallback
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text("TRINITY COLLEGE OF ENGINEERING AND TECHNOLOGY", pageWidth / 2, yPos, { align: 'center' });
        yPos += 15;
    }

    // 2. Exam Details
    doc.setFont('helvetica', 'bold');

    // Line 1: Program & Title
    doc.setFontSize(14);
    doc.text("B.Tech Examination Results", pageWidth / 2, yPos, { align: 'center' });
    yPos += 7;

    // Line 2: Academic Year & Regulation
    doc.setFontSize(12);
    // Spec says: "Regulation: R20"
    doc.text(`(Regulation: R20)   ${student.month_year || 'DEC 2025'}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;

    // 3. Student Details (Grid Layout)
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    // Box for student details
    const boxTop = yPos;
    const boxHeight = 35;
    const boxWidth = pageWidth - (margin * 2);
    // doc.rect(margin, boxTop, boxWidth, boxHeight); // Optional border around details

    const details = [
        { label: "Hall Ticket No", value: htNo },
        { label: "Student Name", value: student.name },
        { label: "Branch", value: student.branch || "Artificial Intelligence & Machine Learning" },
        { label: "Semester", value: student.semester }
    ];

    const leftColX = margin + 5;
    const rightColX = margin + (boxWidth / 2) + 5;
    const labelWidth = 35;

    // Row 1
    let rowY = boxTop + 8;

    // HT No
    doc.setFont('helvetica', 'bold');
    doc.text("Hall Ticket No", leftColX, rowY);
    doc.text(":", leftColX + labelWidth, rowY);
    doc.setFont('helvetica', 'normal');
    doc.text(htNo, leftColX + labelWidth + 3, rowY);

    // Branch (Right side)
    doc.setFont('helvetica', 'bold');
    doc.text("Branch", rightColX, rowY);
    doc.text(":", rightColX + 20, rowY); // Branch label shorter
    doc.setFont('helvetica', 'normal');
    // Wrap branch text if too long
    doc.text(student.branch || "AIML", rightColX + 23, rowY, { maxWidth: (boxWidth / 2) - 30 });

    rowY += 10;

    // Name
    doc.setFont('helvetica', 'bold');
    doc.text("Student Name", leftColX, rowY);
    doc.text(":", leftColX + labelWidth, rowY);
    doc.setFont('helvetica', 'normal');
    doc.text(student.name.toUpperCase(), leftColX + labelWidth + 3, rowY);

    // Semester (Right Side)
    doc.setFont('helvetica', 'bold');
    doc.text("Semester", rightColX, rowY);
    doc.text(":", rightColX + 20, rowY);
    doc.setFont('helvetica', 'normal');
    doc.text(student.semester, rightColX + 23, rowY);

    yPos += boxHeight;

    // 4. Results Table
    const tableHeaders = [["S.No", "Subject Code", "Subject Name", "Grade", "Credits"]];
    const tableData = student.subjects.map((sub, index) => [
        index + 1,
        sub.code,
        sub.name,
        sub.grade,
        sub.credits
    ]);

    doc.autoTable({
        startY: yPos,
        head: tableHeaders,
        body: tableData,
        theme: 'plain', // Cleaner look matches request for strict professional table
        margin: { left: margin, right: margin },
        headStyles: {
            fillColor: [240, 240, 240],
            textColor: [0, 0, 0],
            lineColor: [0, 0, 0],
            lineWidth: 0.1,
            fontStyle: 'bold',
            halign: 'center'
        },
        bodyStyles: {
            textColor: [0, 0, 0],
            lineColor: [220, 220, 220],
            lineWidth: 0.1
        },
        styles: {
            halign: 'center',
            valign: 'middle',
            fontSize: 10,
            cellPadding: 2
        },
        columnStyles: {
            2: { halign: 'left' } // Subject Name left align
        },
        didDrawPage: function (data) {
            // Header is already drawn
        }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // 5. Result Summary
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Result: ${student.status}`, margin, yPos);

    // SGPA on right
    const sgpaText = `SGPA: ${student.gpa}`;
    const sgpaWidth = doc.getTextWidth(sgpaText);
    doc.text(sgpaText, pageWidth - margin - sgpaWidth, yPos);

    yPos += 40; // Space for signatures

    // 6. Signatures
    const sigY = yPos;
    doc.setFontSize(10);

    const sig1 = "Prepared By";
    const sig2 = "Verified By";
    const sig3 = "Controller of Examinations";

    doc.text(sig1, margin + 10, sigY);
    doc.text(sig2, pageWidth / 2, sigY, { align: 'center' });
    doc.text(sig3, pageWidth - margin - 40, sigY);

    // 7. Footer
    const footerY = pageHeight - 15;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    // Line separator
    doc.setLineWidth(0.5);
    doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

    doc.text("This is a computer-generated result sheet.", margin, footerY);
    doc.text("Trinity College of Engineering and Technology, Peddapalli", pageWidth - margin, footerY, { align: 'right' });

    // Save
    doc.save(`Memo_${htNo}.pdf`);
}

// Helper to load image
function getBase64ImageFromUrl(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = url;
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL("image/jpeg");
            resolve(dataURL);
        };
        img.onerror = () => {
            resolve(null);
        };
    });
}

function initHallTicketPage() {
    const htForm = document.getElementById('hallTicketForm');

    // Flatpickr initialization
    flatpickr("#dob", {
        dateFormat: "Y-m-d",
        altInput: true,
        altFormat: "d-m-Y",
        allowInput: true,
        disableMobile: "true"
    });

    if (htForm) {
        htForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const examSeries = document.getElementById('examSeries').value;
            const htNo = document.getElementById('hallTicket').value.trim();
            const dob = document.getElementById('dob').value;

            if (!examSeries || !htNo || !dob) {
                alert("Please fill all details.");
                return;
            }

            const submitBtn = htForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Processing...";
            submitBtn.disabled = true;

            // Fetch student data dynamically based on selected exam series
            fetch(`data/halltickets/${examSeries}.json`)
                .then(response => response.json())
                .then(studentDatabase => {
                    const student = studentDatabase[htNo];

                    if (student && student.dob === dob) {
                        // Success
                        localStorage.setItem('studentHallTicket', JSON.stringify({
                            student: student,
                            htNo: htNo,
                            examSeries: examSeries
                        }));
                        window.location.href = 'view_hallticket.html';
                    } else {
                        // Failure
                        alert("Invalid Hall Ticket Number or Date of Birth. Please check your details.");
                    }
                })
                .catch(err => {
                    console.error("Error", err);
                    alert("System error. Please try again later.");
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

    const { student, htNo, examSeries } = JSON.parse(savedData);

    // Populate Student Details
    if (document.getElementById('htNum')) document.getElementById('htNum').textContent = htNo;
    if (document.getElementById('stName')) document.getElementById('stName').textContent = student.name;
    if (document.getElementById('stBranch')) document.getElementById('stBranch').textContent = student.branch;

    // Father Name
    if (document.getElementById('ftName')) {
        document.getElementById('ftName').textContent = student.father_name || "Review in College Records";
    }

    // Photo
    if (document.getElementById('studentPhotoContainer')) {
        const photoUrl = student.photo || "images/logo.jpg";
        document.getElementById('studentPhotoContainer').innerHTML = `<img src="${photoUrl}" alt="Student Photo" style="width:100%; height:100%; object-fit:cover;">`;
    }

    // Set Exam Series Name
    const examSeriesMap = {
        "BTech4-2Reg": "B.Tech IV Year II Sem Regular Examinations DEC-2025",
        "BTech3-2Sup": "B.Tech III Year II Sem Supplementary Examinations DEC-2025",
        "MBA1Sem": "MBA I Semester Regular/Supplementary Examinations DEC-2025"
    };
    if (document.getElementById('examSeriesName')) {
        document.getElementById('examSeriesName').textContent = examSeriesMap[examSeries] || examSeries;
    }

    // Generate Timetable based on Subjects
    // We will just mock dates starting from next week for each subject
    const tableBody = document.getElementById('timetableBody');
    if (tableBody && student.subjects) {
        tableBody.innerHTML = '';

        let startDate = new Date();
        startDate.setDate(startDate.getDate() + 7); // Start 7 days from now

        student.subjects.forEach((sub, index) => {
            // Skip next Sunday
            if (startDate.getDay() === 0) startDate.setDate(startDate.getDate() + 1);

            const row = document.createElement('tr');
            const examDate = startDate.toISOString().split('T')[0];
            const examTime = "10:00 AM to 01:00 PM";

            row.innerHTML = `
                <td>${examDate}</td>
                <td>${examTime}</td>
                <td>${sub.code}</td>
                <td>${sub.name}</td>
            `;
            tableBody.appendChild(row);

            // Next exam after 2 days
            startDate.setDate(startDate.getDate() + 2);
        });
    }
}
