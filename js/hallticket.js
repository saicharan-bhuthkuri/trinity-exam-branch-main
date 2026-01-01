document.addEventListener('DOMContentLoaded', () => {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';

    // Logic for Hall Ticket Page
    if (currentPath === 'halltickets.html') {
        initHallTicketPage();
    }

    // Logic for View Hall Ticket Page
    if (currentPath === 'view_hallticket.html') {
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

    // Flatpickr initialization
    if (document.getElementById('dob')) {
        flatpickr("#dob", {
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "d-m-Y",
            allowInput: true,
            disableMobile: "true"
        });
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
            const htNo = document.getElementById('hallTicket').value.trim();
            const dob = document.getElementById('dob').value;

            if (!examSeries) {
                showModal("Missing Details", "Please select an **Examination Series**.", "📝");
                return;
            }
            if (!htNo) {
                showModal("Missing Details", "Please enter your **Hall Ticket Number**.", "📝");
                return;
            }
            if (!dob) {
                showModal("Missing Details", "Please select your **Date of Birth**.", "📝");
                return;
            }

            const submitBtn = htForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Processing...";
            submitBtn.disabled = true;

            // Fetch student data dynamically based on selected exam series
            fetch(`data/halltickets/${examSeries}.json`)
                .then(response => {
                    if (!response.ok) throw new Error("Network response was not ok");
                    return response.json();
                })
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
                        showModal("No Record Found", `
                            <div style="text-align: center;">
                                <p>Invalid Hall Ticket Number or Date of Birth.</p>
                                <p style="font-size: 0.9em; color: #666;">Please check: <strong>${htNo}</strong></p>
                            </div>
                        `, "❌");
                    }
                })
                .catch(err => {
                    console.error("Error", err);
                    showModal("System Error", "Unable to fetch data. Please try again later.", "⚠️");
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

    // Father Name & Gender
    if (document.getElementById('ftName')) {
        document.getElementById('ftName').textContent = student.father_name || "Review in College Records";
    }
    if (document.getElementById('stGender')) {
        document.getElementById('stGender').textContent = student.gender || "Not Specified";
    }

    // Photo
    if (document.getElementById('studentPhotoContainer')) {
        const photoUrl = student.photo || "images/logo.jpg";
        document.getElementById('studentPhotoContainer').innerHTML = `<img src="${photoUrl}" alt="Student Photo" style="width:100%; height:100%; object-fit:cover;">`;
    }

    // Set Exam Series Name
    const examSeriesMap = {
        "BTech1-1_CSE": "B.Tech I Year I Semester (CSE) Regular Examinations DEC-2025",
        "BTech1-1_EEE": "B.Tech I Year I Semester (EEE) Regular Examinations DEC-2025",
        "BTech1-1_AIML": "B.Tech I Year I Semester (AIML) Regular Examinations DEC-2025",
        "BTech1-1_ECE": "B.Tech I Year I Semester (ECE) Regular Examinations DEC-2025",
        "BTech1-1_CSM": "B.Tech I Year I Semester (CSM) Regular Examinations DEC-2025"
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
