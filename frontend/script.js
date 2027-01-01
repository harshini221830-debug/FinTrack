

console.log("FINTRACK JAVASCRIPT LOADED");
const API_URL = "http://127.0.0.1:8000";

// Navigation

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {
    link.addEventListener("click", function (event) {
        event.preventDefault();

        const section = this.dataset.section;

        showSection(section);

        navLinks.forEach(item => item.classList.remove("active"));
        this.classList.add("active");
    });
});


function showSection(sectionId) {

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    const selectedSection = document.getElementById(sectionId);

    if (!selectedSection) return;

    selectedSection.classList.add("active");

    const pageName = document.getElementById("page-name");

    if (pageName) {
        pageName.textContent =
            selectedSection.querySelector("h1")?.textContent || "Dashboard";
    }

    // Load dashboard
    if (sectionId === "dashboard") {
        loadDashboard();
    }

    // Load customers
    if (sectionId === "customers") {
        loadCustomers();
    }

    // Load finance accounts
    if (sectionId === "finance") {
        loadFinanceCustomers();
        loadFinanceAccounts();
    }

    // Load payments
    if (sectionId === "payments") {
        loadPaymentAccounts();
        loadPayments();
    }

    // Load extensions
    if (sectionId === "extensions") {
        loadExtensions();
    }

    // Load reminders
    if (sectionId === "reminders") {
        loadReminders();
    }
    // Load employees
if (sectionId === "employees") {
    loadEmployees();
}
}


// Currency formatting
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}

// Safe HTML display
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Backend connection status
async function checkBackend() {
    const statusText = document.getElementById("connection-text");
    const statusDot = document.querySelector(".status-dot");

    try {
        const response = await fetch(`${API_URL}/health`);

        if (!response.ok) throw new Error("Server unavailable");

        statusText.textContent = "Backend Connected";
        statusDot.style.background = "#159b72";
    } catch (error) {
        statusText.textContent = "Backend Offline";
        statusDot.style.background = "#e15c65";
    }
}

// ADMIN DASHBOARD
async function loadDashboard() {
    try {
        const response = await fetch(`${API_URL}/dashboard/summary`);

        if (!response.ok) {
            throw new Error("Dashboard data unavailable");
        }
        const data = await response.json();

// Load dashboard charts
    loadPaymentOverviewChart();
    loadMonthlyCollectionsChart();
    loadAccountStatusChart();

        document.getElementById("total-customers").textContent =
            data.total_customers;

        document.getElementById("total-accounts").textContent =
            data.total_finance_accounts;

        document.getElementById("total-payments").textContent =
            formatCurrency(data.total_payments_collected);

        document.getElementById("pending-balance").textContent =
            formatCurrency(data.total_pending_balance);

        document.getElementById("total-principal").textContent =
            formatCurrency(data.total_principal_amount);

        document.getElementById("overdue-accounts").textContent =
            data.total_overdue_accounts;

        document.getElementById("pending-extensions").textContent = "Loading...";
        document.getElementById("pending-reminders").textContent = "Loading...";

        const [extensionResponse, reminderResponse] = await Promise.all([
            fetch(`${API_URL}/extensions/pending`),
            fetch(`${API_URL}/reminders/`)
        ]);

        if (extensionResponse.ok) {
            const extensions = await extensionResponse.json();
            document.getElementById("pending-extensions").textContent =
                extensions.length;
        } else {
            document.getElementById("pending-extensions").textContent = "—";
        }

        if (reminderResponse.ok) {
            const reminders = await reminderResponse.json();
            const pending = reminders.filter(item => item.status === "Pending");

            document.getElementById("pending-reminders").textContent =
                pending.length;
        } else {
            document.getElementById("pending-reminders").textContent = "—";
        }

        const paymentTable = document.getElementById("recent-payments");

        if (!data.recent_payments.length) {
            paymentTable.innerHTML =
                '<tr><td colspan="4">No payments available</td></tr>';
        } else {
            paymentTable.innerHTML = data.recent_payments.map(payment => `
                <tr>
                    <td>${escapeHTML(payment.customer_name)}</td>
                    <td>${escapeHTML(payment.receipt_number || "—")}</td>
                    <td>${escapeHTML(payment.payment_date)}</td>
                    <td><strong>${formatCurrency(payment.amount)}</strong></td>
                </tr>
            `).join("");
        }

    } catch (error) {
        console.error("Dashboard error:", error);
        document.getElementById("total-customers").textContent = "Error";
        document.getElementById("total-accounts").textContent = "Error";
        document.getElementById("total-payments").textContent = "Error";
        document.getElementById("pending-balance").textContent = "Error";
    }
}

// CUSTOMERS

let customerDirectoryData = [];

async function loadCustomers() {
    const container = document.getElementById("customer-content");
    container.textContent = "Loading customers...";

    try {
        const response = await fetch(`${API_URL}/customers/`);

        if (!response.ok) {
            throw new Error("Could not load customers");
        }

        customerDirectoryData = await response.json();
        displayCustomers(customerDirectoryData);

    } catch (error) {
        container.textContent = error.message;
    }
}


function displayCustomers(customers) {
    const container = document.getElementById("customer-content");

    const isTamil = currentLanguage === "ta";

    if (!customers.length) {
        container.innerHTML = `
            <p>
                ${isTamil
                    ? "வாடிக்கையாளர்கள் யாரும் இல்லை."
                    : "No customers found."}
            </p>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th data-en="ID" data-ta="அடையாள எண்">ID</th>

                        <th data-en="Name" data-ta="பெயர்">Name</th>

                        <th data-en="Phone" data-ta="தொலைபேசி">
                            Phone
                        </th>

                        <th data-en="Email" data-ta="மின்னஞ்சல்">
                            Email
                        </th>

                        <th data-en="Address" data-ta="முகவரி">
                            Address
                        </th>

                        <th data-en="Actions" data-ta="செயல்கள்">
                            Actions
                        </th>
                    </tr>
                </thead>

                <tbody>
                    ${customers.map(customer => `
                        <tr>
                            <td>${customer.id}</td>

                            <td>${escapeHTML(customer.name)}</td>

                            <td>${escapeHTML(customer.phone)}</td>

                            <td>${escapeHTML(customer.email || "—")}</td>

                            <td>${escapeHTML(customer.address || "—")}</td>

                            <td>
                                <button
                                    type="button"
                                    class="edit-btn"
                                    data-en="Edit"
                                    data-ta="திருத்து"
                                    onclick="editCustomer(${customer.id})">
                                    ${isTamil ? "திருத்து" : "Edit"}
                                </button>

                                <button
                                    type="button"
                                    class="delete-btn"
                                    data-en="Delete"
                                    data-ta="நீக்கு"
                                    onclick="deleteCustomer(${customer.id})">
                                    ${isTamil ? "நீக்கு" : "Delete"}
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;

    // Apply the selected language to dynamically generated elements
    if (typeof applyLanguage === "function") {
        applyLanguage();
    }
}

function searchCustomers() {
    const searchValue = document
        .getElementById("customer-search")
        .value.trim().toLowerCase();

    const filteredCustomers = customerDirectoryData.filter(customer =>
        customer.name.toLowerCase().includes(searchValue) ||
        customer.phone.includes(searchValue)
    );

    displayCustomers(filteredCustomers);
}

window.loadCustomers = loadCustomers;
window.searchCustomers = searchCustomers;


// FINANCE ACCOUNTS

// FINANCE ACCOUNTS

async function loadFinanceAccounts() {
    const container = document.getElementById("finance-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "நிதிக் கணக்குகள் ஏற்றப்படுகின்றன..."
        : "Loading finance accounts...";

    try {
        // Fetch finance accounts and customers
        const [accountResponse, customerResponse] = await Promise.all([
            fetch(`${API_URL}/finance/`),
            fetch(`${API_URL}/customers/`)
        ]);

        if (!accountResponse.ok || !customerResponse.ok) {
            throw new Error("Could not load finance data");
        }

        const accounts = await accountResponse.json();
        const customers = await customerResponse.json();

        if (!accounts.length) {
            container.textContent = isTamil
                ? "நிதிக் கணக்குகள் எதுவும் இல்லை."
                : "No finance accounts found.";
            return;
        }

        // Create customer lookup
        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.name;
        });

        // Fetch calculation and payment status for every account
        const accountDetails = await Promise.all(
            accounts.map(async account => {
                try {
                    const [calculationResponse, statusResponse] =
                        await Promise.all([
                            fetch(`${API_URL}/finance/${account.id}/calculation`),
                            fetch(`${API_URL}/finance/${account.id}/status`)
                        ]);

                    if (!calculationResponse.ok || !statusResponse.ok) {
                        throw new Error(
                            `Could not load account ${account.id} details`
                        );
                    }

                    const calculation = await calculationResponse.json();
                    const status = await statusResponse.json();

                    return {
                        account,
                        calculation,
                        status
                    };

                } catch (error) {
                    console.error(
                        `Account ${account.id} loading error:`,
                        error
                    );

                    return {
                        account,
                        calculation: null,
                        status: null
                    };
                }
            })
        );

        // Store account details for View Details buttons
        window.financeAccountDetails = accountDetails.map(item => ({
            ...item,
            customerName:
                customerMap[item.account.customer_id] || "Unknown Customer"
        }));

        // Tamil payment status translations
        const statusTranslations = {
            "Pending": "நிலுவையில்",
            "Partially Paid": "பகுதியளவு செலுத்தப்பட்டது",
            "Overdue": "காலாவதியானது",
            "Paid": "முழுமையாக செலுத்தப்பட்டது",
            "Unknown": "தெரியவில்லை"
        };

        // Generate Finance Account Directory
        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th data-en="Account ID" data-ta="கணக்கு எண்">Account ID</th>
                            <th data-en="Customer" data-ta="வாடிக்கையாளர்">Customer</th>
                            <th data-en="Principal" data-ta="அசல் தொகை">Principal</th>
                            <th data-en="Interest Rate" data-ta="வட்டி விகிதம்">Interest Rate</th>
                            <th data-en="Interest Amount" data-ta="வட்டி தொகை">Interest Amount</th>
                            <th data-en="Total Repayment" data-ta="மொத்த திருப்பிச் செலுத்த வேண்டிய தொகை">Total Repayment</th>
                            <th data-en="Paid" data-ta="செலுத்தியது">Paid</th>
                            <th data-en="Balance" data-ta="மீதித் தொகை">Balance</th>
                            <th data-en="Due Date" data-ta="செலுத்த வேண்டிய தேதி">Due Date</th>
                            <th data-en="Status" data-ta="நிலை">Status</th>
                            <th data-en="Action" data-ta="செயல்">Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${accountDetails.map(item => {

                            const account = item.account;
                            const calculation = item.calculation;
                            const status = item.status;

                            // Interest amount
                            const interestAmount = calculation
                                ? (
                                    calculation.interest_amount ??
                                    calculation.interest ??
                                    0
                                )
                                : 0;

                            // Total repayment
                            const totalRepayment = status
                                ? status.total_repayment
                                : (
                                    calculation?.total_repayment ??
                                    calculation?.total_amount ??
                                    0
                                );

                            // Total amount paid
                            const paidAmount = status
                                ? (
                                    status.total_paid ??
                                    status.paid_amount ??
                                    0
                                )
                                : 0;

                            // Remaining balance
                            const remainingBalance = status
                                ? status.remaining_balance
                                : 0;

                            // Actual payment status from backend
                            const accountStatus =
                                status?.payment_status ||
                                status?.status ||
                                account.status ||
                                "Unknown";

                            // Tamil translation
                            const tamilStatus =
                                statusTranslations[accountStatus] ||
                                accountStatus;

                            // Customer name
                            const customerName =
                                customerMap[account.customer_id] ||
                                (isTamil
                                    ? "தெரியாத வாடிக்கையாளர்"
                                    : "Unknown Customer");

                            return `
                                <tr>
                                    <td>#${account.id}</td>

                                    <td>
                                        ${escapeHTML(customerName)}
                                    </td>

                                    <td>
                                        ${formatCurrency(account.principal_amount)}
                                    </td>

                                    <td>
                                        ${account.interest_rate}%
                                    </td>

                                    <td>
                                        ${formatCurrency(interestAmount)}
                                    </td>

                                    <td>
                                        ${formatCurrency(totalRepayment)}
                                    </td>

                                    <td>
                                        ${formatCurrency(paidAmount)}
                                    </td>

                                    <td>
                                        ${formatCurrency(remainingBalance)}
                                    </td>

                                    <td>
                                        ${escapeHTML(account.due_date)}
                                    </td>

                                    <td
                                        data-en="${escapeHTML(accountStatus)}"
                                        data-ta="${escapeHTML(tamilStatus)}">
                                        ${escapeHTML(
                                            isTamil ? tamilStatus : accountStatus
                                        )}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            class="primary-btn"
                                            data-en="View Details"
                                            data-ta="விவரங்களைக் காண்க"
                                            onclick="viewFinanceAccountDetails(${account.id})">
                                            ${isTamil
                                                ? "விவரங்களைக் காண்க"
                                                : "View Details"}
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>

            <div id="finance-details-panel"></div>
        `;

        // Apply selected language to generated elements
        if (typeof applyLanguage === "function") {
            applyLanguage();
        }

    } catch (error) {
        console.error("Finance account loading error:", error);

        container.textContent = error.message;
    }
}

// PAYMENTS


async function loadPayments() {
    const container = document.getElementById("payment-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "கட்டண வரலாறு ஏற்றப்படுகிறது..."
        : "Loading payments...";

    try {
        const response = await fetch(`${API_URL}/payments/`);

        if (!response.ok) {
            throw new Error("Could not load payments");
        }

        const payments = await response.json();

        if (!payments.length) {
            container.innerHTML = `
                <p
                    data-en="No payments found."
                    data-ta="கட்டண விவரங்கள் எதுவும் இல்லை.">
                    ${isTamil
                        ? "கட்டண விவரங்கள் எதுவும் இல்லை."
                        : "No payments found."}
                </p>
            `;
            return;
        }

        // Payment method translations
        const methodTranslations = {
            "Cash": "ரொக்கம்",
            "UPI": "UPI",
            "Bank Transfer": "வங்கி பரிமாற்றம்"
        };

        // Display payment history
        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th
                                data-en="Payment ID"
                                data-ta="கட்டண எண்">Payment ID</th>

                            <th
                                data-en="Account ID"
                                data-ta="கணக்கு எண்">Account ID</th>

                            <th
                                data-en="Receipt"
                                data-ta="ரசீது">Receipt</th>

                            <th
                                data-en="Amount"
                                data-ta="தொகை">Amount</th>

                            <th
                                data-en="Date"
                                data-ta="தேதி">Date</th>

                            <th
                                data-en="Method"
                                data-ta="செலுத்தும் முறை">Method</th>

                            <th
                                data-en="Action"
                                data-ta="செயல்">Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${payments.map(payment => {

                            const paymentMethod =
                                payment.payment_method || "";

                            const tamilMethod =
                                methodTranslations[paymentMethod] ||
                                paymentMethod;

                            return `
                                <tr>
                                    <td>${payment.payment_id}</td>

                                    <td>${payment.account_id}</td>

                                    <td>
                                        ${escapeHTML(
                                            payment.receipt_number || "—"
                                        )}
                                    </td>

                                    <td>
                                        <strong>
                                            ${formatCurrency(payment.amount)}
                                        </strong>
                                    </td>

                                    <td>
                                        ${escapeHTML(payment.payment_date)}
                                    </td>

                                    <td
                                        data-en="${escapeHTML(paymentMethod)}"
                                        data-ta="${escapeHTML(tamilMethod)}">
                                        ${escapeHTML(
                                            isTamil ? tamilMethod : paymentMethod
                                        )}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            class="primary-btn"
                                            data-en="Download PDF"
                                            data-ta="PDF பதிவிறக்கவும்"
                                            onclick="downloadPaymentReceipt(${payment.payment_id})">
                                            ${isTamil
                                                ? "PDF பதிவிறக்கவும்"
                                                : "Download PDF"}
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

        // Apply selected language to dynamically generated content
        if (typeof applyLanguage === "function") {
            applyLanguage();
        }

    } catch (error) {
        console.error("Payment loading error:", error);
        container.textContent = error.message;
    }
}

// EXTENSION REQUESTS


// EXTENSION REQUESTS

async function loadExtensions() {
    const container = document.getElementById("extension-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "கால நீட்டிப்பு கோரிக்கைகள் ஏற்றப்படுகின்றன..."
        : "Loading extension requests...";

    try {
        const response = await fetch(`${API_URL}/extensions/pending`);

        if (!response.ok) {
            throw new Error("Could not load extension requests");
        }

        const requests = await response.json();

        if (!requests.length) {
            container.innerHTML = `
                <p>
                    ${isTamil
                        ? "நிலுவையில் உள்ள கால நீட்டிப்பு கோரிக்கைகள் எதுவும் இல்லை."
                        : "No pending extension requests."}
                </p>
            `;
            return;
        }

        const statusTranslations = {
            "Pending": "நிலுவையில்",
            "Approved": "அங்கீகரிக்கப்பட்டது",
            "Rejected": "நிராகரிக்கப்பட்டது"
        };

        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>${isTamil ? "கோரிக்கை எண்" : "Request ID"}</th>
                            <th>${isTamil ? "கணக்கு எண்" : "Account ID"}</th>
                            <th>${isTamil ? "காரணம்" : "Reason"}</th>
                            <th>${isTamil ? "கோரப்பட்ட புதிய தேதி" : "Requested Due Date"}</th>
                            <th>${isTamil ? "கோரிக்கை தேதி" : "Request Date"}</th>
                            <th>${isTamil ? "நிலை" : "Status"}</th>
                            <th>${isTamil ? "செயல்கள்" : "Actions"}</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${requests.map(request => {
                            const statusText = isTamil
                                ? (statusTranslations[request.status] || request.status)
                                : request.status;

                            return `
                                <tr>
                                    <td>#${request.id}</td>

                                    <td>#${request.account_id}</td>

                                    <td>${escapeHTML(request.reason)}</td>

                                    <td>${escapeHTML(request.requested_due_date)}</td>

                                    <td>${escapeHTML(request.request_date || "—")}</td>

                                    <td>${escapeHTML(statusText)}</td>

                                    <td>
                                        <button
                                            type="button"
                                            class="primary-btn"
                                            onclick="approveExtension(${request.id})">
                                            ${isTamil ? "அங்கீகரி" : "Approve"}
                                        </button>

                                        <button
                                            type="button"
                                            class="delete-btn"
                                            onclick="rejectExtension(${request.id})">
                                            ${isTamil ? "நிராகரி" : "Reject"}
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Extension loading error:", error);

        container.textContent = isTamil
            ? "கால நீட்டிப்பு கோரிக்கைகளை ஏற்ற முடியவில்லை."
            : error.message;
    }
}


// REMINDERS

async function loadReminders() {
    const container = document.getElementById("reminder-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "நினைவூட்டல்கள் ஏற்றப்படுகின்றன..."
        : "Loading reminders...";

    try {
        const response = await fetch(`${API_URL}/reminders/`);

        if (!response.ok) {
            throw new Error("Could not load reminders");
        }

        const reminders = await response.json();

        // Reminder translations
        const typeTranslations = {
            "Upcoming Due Date": "வரவிருக்கும் கட்டண தேதி",
            "Overdue": "காலாவதியானது"
        };

        const statusTranslations = {
            "Pending": "நிலுவையில்",
            "Sent": "அனுப்பப்பட்டது"
        };

        container.innerHTML = `
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:20px;">

                <button
                    type="button"
                    class="primary-btn"
                    data-en="Generate Upcoming Reminders"
                    data-ta="வரவிருக்கும் நினைவூட்டல்களை உருவாக்கவும்"
                    onclick="generateReminders('upcoming')">
                    ${isTamil
                        ? "வரவிருக்கும் நினைவூட்டல்களை உருவாக்கவும்"
                        : "Generate Upcoming Reminders"}
                </button>

                <button
                    type="button"
                    class="primary-btn"
                    data-en="Generate Overdue Reminders"
                    data-ta="காலாவதியான நினைவூட்டல்களை உருவாக்கவும்"
                    onclick="generateReminders('overdue')">
                    ${isTamil
                        ? "காலாவதியான நினைவூட்டல்களை உருவாக்கவும்"
                        : "Generate Overdue Reminders"}
                </button>

            </div>

            ${reminders.length === 0
                ? `
                    <p>
                        ${isTamil
                            ? "நினைவூட்டல்கள் எதுவும் இல்லை."
                            : "No reminders found."}
                    </p>
                `
                : `
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th data-en="Reminder ID" data-ta="நினைவூட்டல் எண்">Reminder ID</th>
                                    <th data-en="Account ID" data-ta="கணக்கு எண்">Account ID</th>
                                    <th data-en="Type" data-ta="வகை">Type</th>
                                    <th data-en="Message" data-ta="செய்தி">Message</th>
                                    <th data-en="Date" data-ta="தேதி">Date</th>
                                    <th data-en="Status" data-ta="நிலை">Status</th>
                                    <th data-en="Action" data-ta="செயல்">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${reminders.map(reminder => {

                                    const reminderType =
                                        reminder.reminder_type || "—";

                                    const tamilType =
                                        typeTranslations[reminderType] ||
                                        reminderType;

                                    const status =
                                        reminder.status || "—";

                                    const tamilStatus =
                                        statusTranslations[status] ||
                                        status;

                                    // Translate reminder message
                                    const messageEnglish =
                                        reminder.message || "—";

                                    const dueDateMatch =
                                        messageEnglish.match(/\d{4}-\d{2}-\d{2}/);

                                    const dueDate = dueDateMatch
                                        ? dueDateMatch[0]
                                        : "";

                                    let messageTamil = messageEnglish;

                                    if (
                                        reminderType === "Overdue" &&
                                        dueDate
                                    ) {
                                        messageTamil =
                                            `தாமதமான கட்டண நினைவூட்டல்: நிதிக் கணக்கு ${reminder.account_id} செலுத்த வேண்டிய தேதி ${dueDate}.`;

                                    } else if (
                                        reminderType === "Upcoming Due Date" &&
                                        dueDate
                                    ) {
                                        messageTamil =
                                            `கட்டண நினைவூட்டல்: உங்கள் நிதிக் கணக்கு ${reminder.account_id} செலுத்த வேண்டிய தேதி ${dueDate}.`;
                                    }

                                    const actionButton =
                                        status === "Pending" &&
                                        !reminder.is_sent
                                            ? `
                                                <button
                                                    type="button"
                                                    class="primary-btn"
                                                    data-en="Mark as Sent"
                                                    data-ta="அனுப்பியதாகக் குறிக்கவும்"
                                                    onclick="markReminderAsSent(${reminder.id})">
                                                    ${isTamil
                                                        ? "அனுப்பியதாகக் குறிக்கவும்"
                                                        : "Mark as Sent"}
                                                </button>
                                            `
                                            : "—";

                                    return `
                                        <tr>
                                            <td>#${reminder.id}</td>

                                            <td>#${reminder.account_id}</td>

                                            <td
                                                data-en="${escapeHTML(reminderType)}"
                                                data-ta="${escapeHTML(tamilType)}">
                                                ${escapeHTML(
                                                    isTamil ? tamilType : reminderType
                                                )}
                                            </td>

                                            <td
                                                data-en="${escapeHTML(messageEnglish)}"
                                                data-ta="${escapeHTML(messageTamil)}">
                                                ${escapeHTML(
                                                    isTamil ? messageTamil : messageEnglish
                                                )}
                                            </td>

                                            <td>
                                                ${escapeHTML(reminder.reminder_date || "—")}
                                            </td>

                                            <td
                                                data-en="${escapeHTML(status)}"
                                                data-ta="${escapeHTML(tamilStatus)}">
                                                ${escapeHTML(
                                                    isTamil ? tamilStatus : status
                                                )}
                                            </td>

                                            <td>${actionButton}</td>
                                        </tr>
                                    `;
                                }).join("")}
                            </tbody>
                        </table>
                    </div>
                `
            }
        `;

        if (typeof applyLanguage === "function") {
            applyLanguage();
        }

    } catch (error) {
        console.error("Reminder loading error:", error);

        container.textContent = isTamil
            ? "நினைவூட்டல்களை ஏற்ற முடியவில்லை."
            : error.message;
    }
}

// CUSTOMER PORTAL


// CUSTOMER PORTAL

async function loadCustomerPortal() {
    const customerId = document.getElementById("portal-customer-id").value;
    const container = document.getElementById("portal-content");
    const isTamil = currentLanguage === "ta";

    if (!customerId || Number(customerId) <= 0) {
        container.textContent = isTamil
            ? "சரியான வாடிக்கையாளர் எண்ணை உள்ளிடவும்."
            : "Please enter a valid customer ID.";
        return;
    }

    container.textContent = isTamil
        ? "வாடிக்கையாளர் கணக்கு ஏற்றப்படுகிறது..."
        : "Loading customer account...";

    try {
        const response = await fetch(
            `${API_URL}/portal/customer/${encodeURIComponent(customerId)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : (isTamil
                        ? "வாடிக்கையாளரைக் கண்டறிய முடியவில்லை."
                        : "Customer not found")
            );
        }

        const customer = data.customer;
        const accounts = data.finance_accounts || [];

        // Tamil translations
        const statusTranslations = {
            "Pending": "நிலுவையில்",
            "Partially Paid": "பகுதியளவு செலுத்தப்பட்டது",
            "Overdue": "காலாவதியானது",
            "Paid": "முழுமையாக செலுத்தப்பட்டது"
        };

        const frequencyTranslations = {
            "Monthly": "மாதந்தோறும்",
            "Weekly": "வாரந்தோறும்",
            "Daily": "தினமும்"
        };

        const methodTranslations = {
            "Cash": "ரொக்கம்",
            "UPI": "UPI",
            "Bank Transfer": "வங்கி பரிமாற்றம்"
        };

        const extensionStatusTranslations = {
            "Pending": "நிலுவையில்",
            "Approved": "அங்கீகரிக்கப்பட்டது",
            "Rejected": "நிராகரிக்கப்பட்டது"
        };

        // Customer Profile
        container.innerHTML = `
            <div class="panel">

                <h3>
                    ${isTamil ? "வாடிக்கையாளர் விவரம்" : "Customer Profile"}
                </h3>

                <div class="overview-item">
                    <span>${isTamil ? "வாடிக்கையாளர் எண்" : "Customer ID"}</span>
                    <strong>${customer.customer_id}</strong>
                </div>

                <div class="overview-item">
                    <span>${isTamil ? "வாடிக்கையாளர் பெயர்" : "Customer Name"}</span>
                    <strong>${escapeHTML(customer.name)}</strong>
                </div>

                <div class="overview-item">
                    <span>${isTamil ? "தொலைபேசி எண்" : "Phone"}</span>
                    <strong>${escapeHTML(customer.phone)}</strong>
                </div>

                <div class="overview-item">
                    <span>${isTamil ? "மின்னஞ்சல்" : "Email"}</span>
                    <strong>
                        ${escapeHTML(
                            customer.email ||
                            (isTamil ? "வழங்கப்படவில்லை" : "Not provided")
                        )}
                    </strong>
                </div>

                <div class="overview-item">
                    <span>${isTamil ? "முகவரி" : "Address"}</span>
                    <strong>
                        ${escapeHTML(
                            customer.address ||
                            (isTamil ? "வழங்கப்படவில்லை" : "Not provided")
                        )}
                    </strong>
                </div>

                <div class="overview-item">
                    <span>
                        ${isTamil
                            ? "மொத்த நிதிக் கணக்குகள்"
                            : "Total Finance Accounts"}
                    </span>
                    <strong>${data.total_finance_accounts}</strong>
                </div>

            </div>

            ${
                accounts.length === 0
                    ? `
                        <p>
                            ${isTamil
                                ? "நிதிக் கணக்குகள் எதுவும் இல்லை."
                                : "No finance accounts found."}
                        </p>
                    `
                    : accounts.map(account => {

                        const payments = account.payment_history || [];
                        const extensions = account.extension_history || [];

                        const paymentStatus =
                            account.payment_status || "Unavailable";

                        const displayPaymentStatus = isTamil
                            ? (
                                statusTranslations[paymentStatus] ||
                                paymentStatus
                            )
                            : paymentStatus;

                        const frequency =
                            account.payment_frequency || "—";

                        const displayFrequency = isTamil
                            ? (
                                frequencyTranslations[frequency] ||
                                frequency
                            )
                            : frequency;

                        return `
                            <div class="panel" style="margin-top:20px;">

                                <h3>
                                    ${
                                        isTamil
                                            ? "நிதிக் கணக்கு"
                                            : "Finance Account"
                                    }
                                    #${account.account_id}
                                </h3>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "அசல் தொகை" : "Principal Amount"}
                                    </span>
                                    <strong>
                                        ${formatCurrency(account.principal_amount)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "வட்டி விகிதம்" : "Interest Rate"}
                                    </span>
                                    <strong>${account.interest_rate}%</strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "கட்டண இடைவெளி" : "Payment Frequency"}
                                    </span>
                                    <strong>${escapeHTML(displayFrequency)}</strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil
                                            ? "மொத்த திருப்பிச் செலுத்த வேண்டிய தொகை"
                                            : "Total Repayment"}
                                    </span>
                                    <strong>
                                        ${formatCurrency(account.total_repayment)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "செலுத்திய தொகை" : "Amount Paid"}
                                    </span>
                                    <strong>
                                        ${formatCurrency(account.total_paid)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "மீதமுள்ள தொகை" : "Remaining Balance"}
                                    </span>
                                    <strong>
                                        ${formatCurrency(account.remaining_balance)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "ஒப்பந்த தேதி" : "Agreement Date"}
                                    </span>
                                    <strong>
                                        ${escapeHTML(account.agreement_date)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "செலுத்த வேண்டிய தேதி" : "Due Date"}
                                    </span>
                                    <strong>
                                        ${escapeHTML(account.due_date)}
                                    </strong>
                                </div>

                                <div class="overview-item">
                                    <span>
                                        ${isTamil ? "கட்டண நிலை" : "Payment Status"}
                                    </span>
                                    <strong>
                                        ${escapeHTML(
                                            isTamil && paymentStatus === "Unavailable"
                                                ? "கிடைக்கவில்லை"
                                                : displayPaymentStatus
                                        )}
                                    </strong>
                                </div>

                                <hr>

                                <!-- PAYMENT HISTORY -->

                                <h3>
                                    ${isTamil ? "கட்டண வரலாறு" : "Payment History"}
                                </h3>

                                ${
                                    payments.length === 0
                                        ? `
                                            <p>
                                                ${isTamil
                                                    ? "இந்தக் கணக்கிற்கு எந்தக் கட்டணமும் பதிவு செய்யப்படவில்லை."
                                                    : "No payments recorded for this account."}
                                            </p>
                                        `
                                        : `
                                            <div class="table-container">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>${isTamil ? "கட்டண எண்" : "Payment ID"}</th>
                                                            <th>${isTamil ? "ரசீது" : "Receipt"}</th>
                                                            <th>${isTamil ? "தொகை" : "Amount"}</th>
                                                            <th>${isTamil ? "தேதி" : "Date"}</th>
                                                            <th>${isTamil ? "செலுத்தும் முறை" : "Method"}</th>
                                                            <th>${isTamil ? "செயல்" : "Action"}</th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        ${payments.map(payment => {

                                                            const method =
                                                                payment.payment_method || "—";

                                                            const displayMethod = isTamil
                                                                ? (
                                                                    methodTranslations[method] ||
                                                                    method
                                                                )
                                                                : method;

                                                            return `
                                                                <tr>
                                                                    <td>#${payment.payment_id}</td>

                                                                    <td>
                                                                        ${escapeHTML(
                                                                            payment.receipt_number || "—"
                                                                        )}
                                                                    </td>

                                                                    <td>
                                                                        ${formatCurrency(payment.amount)}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(payment.payment_date)}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(displayMethod)}
                                                                    </td>

                                                                    <td>
                                                                        <button
                                                                            type="button"
                                                                            class="primary-btn"
                                                                            onclick="downloadPaymentReceipt(${Number(payment.payment_id)})">
                                                                            ${isTamil
                                                                                ? "ரசீதைப் பதிவிறக்கவும்"
                                                                                : "Download Receipt"}
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            `;
                                                        }).join("")}
                                                    </tbody>
                                                </table>
                                            </div>
                                        `
                                }

                                <hr>

                                <!-- EXTENSION HISTORY -->

                                <h3>
                                    ${
                                        isTamil
                                            ? "கால நீட்டிப்பு கோரிக்கை வரலாறு"
                                            : "Extension Request History"
                                    }
                                </h3>

                                ${
                                    extensions.length === 0
                                        ? `
                                            <p>
                                                ${isTamil
                                                    ? "கால நீட்டிப்பு கோரிக்கைகள் எதுவும் இல்லை."
                                                    : "No extension requests found."}
                                            </p>
                                        `
                                        : `
                                            <div class="table-container">
                                                <table>
                                                    <thead>
                                                        <tr>
                                                            <th>${isTamil ? "கோரிக்கை எண்" : "Request ID"}</th>
                                                            <th>${isTamil ? "காரணம்" : "Reason"}</th>
                                                            <th>${isTamil ? "கோரப்பட்ட புதிய தேதி" : "Requested Due Date"}</th>
                                                            <th>${isTamil ? "கோரிக்கை தேதி" : "Request Date"}</th>
                                                            <th>${isTamil ? "நிலை" : "Status"}</th>
                                                            <th>${isTamil ? "பணியாளர் குறிப்புகள்" : "Employee Remarks"}</th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        ${extensions.map(extension => {

                                                            const extensionStatus =
                                                                extension.status || "—";

                                                            const displayExtensionStatus = isTamil
                                                                ? (
                                                                    extensionStatusTranslations[extensionStatus] ||
                                                                    extensionStatus
                                                                )
                                                                : extensionStatus;

                                                            return `
                                                                <tr>
                                                                    <td>#${extension.request_id}</td>

                                                                    <td>
                                                                        ${escapeHTML(extension.reason)}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(extension.requested_due_date)}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(extension.request_date || "—")}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(displayExtensionStatus)}
                                                                    </td>

                                                                    <td>
                                                                        ${escapeHTML(
                                                                            extension.employee_remarks || "—"
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            `;
                                                        }).join("")}
                                                    </tbody>
                                                </table>
                                            </div>
                                        `
                                }

                            </div>
                        `;
                    }).join("")
            }
        `;

    } catch (error) {
        console.error("Customer portal error:", error);

        container.textContent = isTamil
            ? `வாடிக்கையாளர் கணக்கை ஏற்ற முடியவில்லை: ${error.message}`
            : error.message;
    }
}

window.loadCustomerPortal = loadCustomerPortal;

// LANGUAGE SWITCH
let currentLanguage = "en";

const translations = {
    en: {
        dashboard: "Dashboard",
        customers: "Customers",
        finance: "Finance Accounts",
        payments: "Payments",
        extensions: "Extensions",
        reminders: "Reminders",
        portal: "Customer Portal"
    },

    ta: {
        dashboard: "முகப்பு",
        customers: "வாடிக்கையாளர்கள்",
        finance: "நிதி கணக்குகள்",
        payments: "பணம் செலுத்துதல்",
        extensions: "கால நீட்டிப்புகள்",
        reminders: "நினைவூட்டல்கள்",
        portal: "வாடிக்கையாளர் பகுதி"
    }
};

// Apply the selected language
function applyLanguage() {

    // Translate sidebar navigation
    navLinks.forEach(link => {
        const section = link.dataset.section;
        const label = translations[currentLanguage][section];

        if (label && link.lastChild) {
            link.lastChild.textContent = " " + label;
        }
    });

    // Translate elements having data-en and data-ta attributes
    document.querySelectorAll("[data-en][data-ta]").forEach(element => {

        const translatedText =
            currentLanguage === "en"
                ? element.dataset.en
                : element.dataset.ta;

        if (
            element.tagName === "INPUT" ||
            element.tagName === "TEXTAREA"
        ) {
            element.placeholder = translatedText;
        } else {
            element.textContent = translatedText;
        }
    });

    // Update language button
    const languageButton = document.getElementById("language-toggle");

    languageButton.textContent =
        currentLanguage === "en" ? "EN / தமிழ்" : "தமிழ் / EN";

    // Update breadcrumb
    const activeLink = document.querySelector(".nav-link.active");

    if (activeLink) {
        const section = activeLink.dataset.section;
        const pageName = document.getElementById("page-name");

        if (pageName) {
            pageName.textContent = translations[currentLanguage][section];
        }
    }
}

// Language toggle event
document.getElementById("language-toggle").addEventListener("click", function () {

    currentLanguage = currentLanguage === "en" ? "ta" : "en";

    applyLanguage();
});

// Initial page load
document.addEventListener("DOMContentLoaded", function () {
    checkBackend();
    loadDashboard();

    // Refresh backend status every 30 seconds
    setInterval(checkBackend, 30000);
});
console.log("FINTRACK JAVASCRIPT FINISHED");


// CUSTOMER REGISTRATION - ENGLISH / TAMIL

async function submitCustomer(event) {
    event.preventDefault();

    const isTamil = currentLanguage === "ta";

    const customerData = {
        name: document.getElementById("customer-name").value.trim(),
        phone: document.getElementById("customer-phone").value.trim(),
        email: document.getElementById("customer-email").value.trim() || null,
        address: document.getElementById("customer-address").value.trim() || null
    };

    const message = document.getElementById("customer-message");
    const submitButton = event.target.querySelector('button[type="submit"]');

    const buttonText = isTamil
        ? "வாடிக்கையாளரைப் பதிவு செய்யவும்"
        : "Register Customer";

    const messages = {
        registering: isTamil
            ? "பதிவு செய்யப்படுகிறது..."
            : "Registering...",

        success: isTamil
            ? "வாடிக்கையாளர் வெற்றிகரமாகப் பதிவு செய்யப்பட்டார்!"
            : "Customer registered successfully!",

        failure: isTamil
            ? "வாடிக்கையாளரைப் பதிவு செய்ய முடியவில்லை."
            : "Customer registration failed",

        connectionError: isTamil
            ? "சேவையகத்துடன் இணைக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
            : "Could not connect to the server. Please try again.",

        validationError: isTamil
            ? "உள்ளிட்ட விவரங்களைச் சரிபார்க்கவும்."
            : "Please check the entered details."
    };

    try {
        submitButton.disabled = true;
        submitButton.textContent = messages.registering;

        message.textContent = "";

        const response = await fetch(`${API_URL}/customers/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(customerData)
        });

        const result = await response.json();

        if (!response.ok) {
            let errorMessage = messages.failure;

            if (Array.isArray(result.detail)) {
                errorMessage = messages.validationError;

            } else if (typeof result.detail === "string") {
                const errorTranslations = {
                    "Customer already exists":
                        "இந்த வாடிக்கையாளர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார்.",

                    "Customer not found":
                        "வாடிக்கையாளர் கிடைக்கவில்லை."
                };

                errorMessage = isTamil
                    ? (errorTranslations[result.detail] || result.detail)
                    : result.detail;

            }

            throw new Error(errorMessage);
        }

        // Display success message
        message.textContent = messages.success;
        message.style.color = "green";

        // Reset registration form
        document.getElementById("customer-form").reset();

        // Refresh customer directory and dashboard
        await loadCustomers();
        await loadDashboard();

    } catch (error) {
        console.error("Customer registration error:", error);

        message.textContent =
            error instanceof TypeError
                ? messages.connectionError
                : error.message || messages.failure;

        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = buttonText;
    }
}

window.submitCustomer = submitCustomer;

async function editCustomer(customerId) {
    const customer = customerDirectoryData.find(
        item => item.id === customerId
    );

    if (!customer) {
        alert("Customer not found");
        return;
    }

    const name = prompt("Enter customer name:", customer.name);
    if (name === null) return;

    const phone = prompt("Enter phone number:", customer.phone);
    if (phone === null) return;

    const email = prompt("Enter email address:", customer.email || "");
    if (email === null) return;

    const address = prompt("Enter address:", customer.address || "");
    if (address === null) return;

    if (!name.trim() || !/^[0-9]{10}$/.test(phone.trim())) {
        alert("Please enter a valid name and 10-digit phone number.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/customers/${customerId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim() || null,
                address: address.trim() || null
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Update failed");
        }

        alert("Customer updated successfully!");

        await loadCustomers();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

window.editCustomer = editCustomer;

async function deleteCustomer(customerId) {
    const customer = customerDirectoryData.find(
        item => item.id === customerId
    );

    if (!customer) {
        alert("Customer not found");
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/customers/${customerId}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Customer deletion failed");
        }

        alert("Customer deleted successfully!");

        await loadCustomers();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

window.deleteCustomer = deleteCustomer;

async function loadFinanceCustomers() {
    const dropdown = document.getElementById("finance-customer");

    try {
        const response = await fetch(`${API_URL}/customers/`);

        if (!response.ok) {
            throw new Error("Could not load customers");
        }

        const customers = await response.json();

        dropdown.innerHTML = `
            <option value="">Choose a customer</option>
            ${customers.map(customer => `
                <option value="${customer.id}">
                    ${escapeHTML(customer.name)} - ${escapeHTML(customer.phone)}
                </option>
            `).join("")}
        `;

    } catch (error) {
        dropdown.innerHTML = `
            <option value="">Unable to load customers</option>
        `;
        console.error(error);
    }
}

window.loadFinanceCustomers = loadFinanceCustomers;



// FINANCE ACCOUNT CREATION - ENGLISH / TAMIL

async function submitFinanceAccount(event) {
    event.preventDefault();

    const isTamil = currentLanguage === "ta";

    const accountData = {
        customer_id: Number(document.getElementById("finance-customer").value),
        principal_amount: Number(document.getElementById("principal-amount").value),
        interest_rate: Number(document.getElementById("interest-rate").value),
        payment_frequency: document.getElementById("payment-frequency").value,
        agreement_date: document.getElementById("agreement-date").value,
        due_date: document.getElementById("due-date").value
    };

    const message = document.getElementById("finance-message");
    const submitButton = event.target.querySelector('button[type="submit"]');

    const messages = {
        creating: isTamil
            ? "உருவாக்கப்படுகிறது..."
            : "Creating...",

        success: isTamil
            ? "நிதிக் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது!"
            : "Finance account created successfully!",

        failure: isTamil
            ? "நிதிக் கணக்கை உருவாக்க முடியவில்லை."
            : "Finance account creation failed",

        connectionError: isTamil
            ? "சேவையகத்துடன் இணைக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
            : "Could not connect to the server. Please try again.",

        validationError: isTamil
            ? "உள்ளிட்ட விவரங்களைச் சரிபார்க்கவும்."
            : "Please check the entered details.",

        button: isTamil
            ? "நிதிக் கணக்கை உருவாக்கவும்"
            : "Create Finance Account"
    };

    try {
        submitButton.disabled = true;
        submitButton.textContent = messages.creating;
        message.textContent = "";

        const response = await fetch(`${API_URL}/finance/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(accountData)
        });

        const result = await response.json();

        if (!response.ok) {
            let errorMessage = messages.failure;

            if (Array.isArray(result.detail)) {
                errorMessage = messages.validationError;
            } else if (typeof result.detail === "string") {
                errorMessage = isTamil
                    ? messages.failure + " (" + result.detail + ")"
                    : result.detail;
            }

            throw new Error(errorMessage);
        }

        // Display success message
        message.textContent = messages.success;
        message.style.color = "green";

        // Reset form
        document.getElementById("finance-form").reset();

        // Refresh finance accounts and dashboard
        await loadFinanceAccounts();
        await loadDashboard();

    } catch (error) {
        console.error("Finance account creation error:", error);

        message.textContent =
            error instanceof TypeError
                ? messages.connectionError
                : error.message || messages.failure;

        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = messages.button;
    }
}

window.submitFinanceAccount = submitFinanceAccount;

function viewFinanceAccountDetails(accountId) {

    const item = window.financeAccountDetails?.find(
        data => data.account.id === accountId
    );

    const panel = document.getElementById("finance-details-panel");

    if (!item || !panel) {
        alert("Account details are unavailable.");
        return;
    }

    const account = item.account;
    const calculation = item.calculation;
    const status = item.status;

    const interestAmount = calculation
        ? (calculation.interest_amount ?? calculation.interest ?? 0)
        : 0;

    const totalRepayment = status
        ? status.total_repayment
        : (calculation?.total_repayment ?? 0);

    const paidAmount = status
        ? (status.paid_amount ?? status.total_paid ?? 0)
        : 0;

    const remainingBalance = status
        ? status.remaining_balance
        : 0;

    panel.innerHTML = `
        <div class="panel">
            <h3>Finance Account Details - #${account.id}</h3>

            <p><strong>Customer:</strong>
                ${escapeHTML(item.customerName)}
            </p>

            <p><strong>Principal Amount:</strong>
                ${formatCurrency(account.principal_amount)}
            </p>

            <p><strong>Interest Rate:</strong>
                ${account.interest_rate}%
            </p>

            <p><strong>Interest Amount:</strong>
                ${formatCurrency(interestAmount)}
            </p>

            <p><strong>Total Repayment:</strong>
                ${formatCurrency(totalRepayment)}
            </p>

            <p><strong>Amount Paid:</strong>
                ${formatCurrency(paidAmount)}
            </p>

            <p><strong>Remaining Balance:</strong>
                ${formatCurrency(remainingBalance)}
            </p>

            <p><strong>Payment Frequency:</strong>
                ${escapeHTML(account.payment_frequency)}
            </p>

            <p><strong>Agreement Date:</strong>
                ${escapeHTML(account.agreement_date)}
            </p>

            <p><strong>Due Date:</strong>
                ${escapeHTML(account.due_date)}
            </p>

            <p><strong>Status:</strong>
                ${escapeHTML(status?.payment_status || account.status)}
            </p>

            <button class="primary-btn" onclick="closeFinanceAccountDetails()">
                Close Details
            </button>
        </div>
    `;

    panel.scrollIntoView({ behavior: "smooth" });
}

function closeFinanceAccountDetails() {
    const panel = document.getElementById("finance-details-panel");

    if (panel) {
        panel.innerHTML = "";
    }
}

window.viewFinanceAccountDetails = viewFinanceAccountDetails;
window.closeFinanceAccountDetails = closeFinanceAccountDetails;



async function loadPayments() {
    const container = document.getElementById("payment-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "கட்டண வரலாறு ஏற்றப்படுகிறது..."
        : "Loading payments...";

    try {
        const response = await fetch(`${API_URL}/payments/`);

        if (!response.ok) {
            throw new Error("Could not load payments");
        }

        const payments = await response.json();

        if (!payments.length) {
            container.textContent = isTamil
                ? "கட்டண விவரங்கள் எதுவும் இல்லை."
                : "கட்டண விவரங்கள் எதுவும் இல்லை.";
            return;
        }

        const methodTranslations = {
            "Cash": "ரொக்கம்",
            "UPI": "UPI",
            "Bank Transfer": "வங்கி பரிமாற்றம்"
        };

        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>${isTamil ? "கட்டண எண்" : "Payment ID"}</th>
                            <th>${isTamil ? "கணக்கு எண்" : "Account ID"}</th>
                            <th>${isTamil ? "ரசீது" : "Receipt"}</th>
                            <th>${isTamil ? "தொகை" : "Amount"}</th>
                            <th>${isTamil ? "தேதி" : "Date"}</th>
                            <th>${isTamil ? "செலுத்தும் முறை" : "Method"}</th>
                            <th>${isTamil ? "செயல்" : "Action"}</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${payments.map(payment => `
                            <tr>
                                <td>${payment.payment_id}</td>

                                <td>${payment.account_id}</td>

                                <td>
                                    ${escapeHTML(payment.receipt_number || "—")}
                                </td>

                                <td>
                                    <strong>
                                        ${formatCurrency(payment.amount)}
                                    </strong>
                                </td>

                                <td>
                                    ${escapeHTML(payment.payment_date)}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        isTamil
                                            ? (methodTranslations[payment.payment_method] || payment.payment_method)
                                            : payment.payment_method
                                    )}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="primary-btn"
                                        onclick="downloadPaymentReceipt(${payment.payment_id})">
                                        ${isTamil
                                            ? "PDF பதிவிறக்கவும்"
                                            : "Download PDF"}
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Payment loading error:", error);
        container.textContent = error.message;
    }
}




// PAYMENT SUBMISSION - ENGLISH / TAMIL

async function submitPayment(event) {
    event.preventDefault();

    const isTamil = currentLanguage === "ta";

    const message = document.getElementById("payment-message");
    const submitButton = event.target.querySelector(
        'button[type="submit"]'
    );

    const paymentData = {
        account_id: Number(
            document.getElementById("payment-account").value
        ),
        amount: Number(
            document.getElementById("payment-amount").value
        ),
        payment_date: document.getElementById("payment-date").value,
        payment_method: document.getElementById("payment-method").value,
        reference_number:
            document.getElementById("payment-reference").value.trim() || null,
        notes:
            document.getElementById("payment-notes").value.trim() || null
    };

    const messages = {
        selectAccount: isTamil
            ? "நிதிக் கணக்கைத் தேர்ந்தெடுத்து சரியான தொகையை உள்ளிடவும்."
            : "Please select an account and enter a valid amount.",

        recording: isTamil
            ? "கட்டணம் பதிவு செய்யப்படுகிறது..."
            : "Recording Payment...",

        success: isTamil
            ? "கட்டணம் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!"
            : "Payment recorded successfully!",

        failure: isTamil
            ? "கட்டணத்தைப் பதிவு செய்ய முடியவில்லை."
            : "Payment recording failed",

        connectionError: isTamil
            ? "சேவையகத்துடன் இணைக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
            : "Could not connect to the server. Please try again.",

        button: isTamil
            ? "கட்டணத்தைப் பதிவு செய்யவும்"
            : "Record Payment",

        receipt: isTamil
            ? "ரசீது எண்"
            : "Receipt"
    };

    // Validate payment details
    if (
        !paymentData.account_id ||
        !Number.isFinite(paymentData.amount) ||
        paymentData.amount <= 0 ||
        !paymentData.payment_date ||
        !paymentData.payment_method
    ) {
        message.textContent = messages.selectAccount;
        message.style.color = "red";
        return;
    }

    // Translate known backend errors
    function translatePaymentError(errorText) {
        const errorTranslations = {
            "Payment exceeds remaining balance":
                "செலுத்த வேண்டிய மீதித் தொகையை விட கட்டணம் அதிகமாக உள்ளது.",

            "Payment amount must be greater than zero":
                "கட்டணத் தொகை பூஜ்ஜியத்தை விட அதிகமாக இருக்க வேண்டும்.",

            "Finance account not found":
                "நிதிக் கணக்கு கிடைக்கவில்லை.",

            "Invalid payment method":
                "தவறான கட்டண முறை.",

            "Payment recording failed":
                "கட்டணத்தைப் பதிவு செய்ய முடியவில்லை."
        };

        return isTamil
            ? (errorTranslations[errorText] || errorText)
            : errorText;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = messages.recording;
        message.textContent = "";

        const response = await fetch(`${API_URL}/payments/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(paymentData)
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("Payment API error:", result);

            let errorMessage = messages.failure;

            if (Array.isArray(result.detail)) {
                errorMessage = result.detail.map(item => {
                    const field = item.loc?.slice(1).join(".") || "Field";

                    const fieldTranslations = {
                        account_id: "நிதிக் கணக்கு எண்",
                        amount: "கட்டணத் தொகை",
                        payment_date: "கட்டண தேதி",
                        payment_method: "கட்டண முறை",
                        reference_number: "பரிவர்த்தனை குறிப்பு எண்",
                        notes: "குறிப்புகள்"
                    };

                    const fieldName = isTamil
                        ? (fieldTranslations[field] || field)
                        : field;

                    return `${fieldName}: ${item.msg}`;
                }).join("; ");

            } else if (typeof result.detail === "string") {
                errorMessage = translatePaymentError(result.detail);

            } else if (result.detail) {
                errorMessage = JSON.stringify(result.detail);
            }

            throw new Error(errorMessage);
        }

        // Display successful payment message
        message.textContent =
            `${messages.success} ${messages.receipt}: ${result.receipt_number}`;

        message.style.color = "green";

        // Reset payment form
        document.getElementById("payment-form").reset();

        // Refresh payment and account information
        await loadPayments();
        await loadPaymentAccounts();
        await loadDashboard();

    } catch (error) {
        console.error("Payment submission error:", error);

        message.textContent =
            error instanceof TypeError
                ? messages.connectionError
                : error.message || messages.failure;

        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent =
            currentLanguage === "ta"
                ? "கட்டணத்தைப் பதிவு செய்யவும்"
                : "Record Payment";
    }
}

window.submitPayment = submitPayment;

function downloadPaymentReceipt(paymentId) {
    const link = document.createElement("a");

    link.href = `${API_URL}/payments/${paymentId}/receipt`;
    link.download = `FinTrack_Receipt_${paymentId}.pdf`;
    link.target = "_blank";

    document.body.appendChild(link);
    link.click();
    link.remove();
}

window.downloadPaymentReceipt = downloadPaymentReceipt;


// MARK REMINDER AS SENT - ENGLISH / TAMIL

async function markReminderAsSent(reminderId) {

    const isTamil = currentLanguage === "ta";

    const confirmed = confirm(
        isTamil
            ? "இந்த நினைவூட்டலை அனுப்பியதாகக் குறிக்க விரும்புகிறீர்களா?"
            : "Are you sure you want to mark this reminder as sent?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/reminders/${reminderId}/send`,
            {
                method: "PUT"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            const errorTranslations = {
                "Reminder not found":
                    "நினைவூட்டல் கிடைக்கவில்லை.",

                "Reminder has already been marked as sent":
                    "இந்த நினைவூட்டல் ஏற்கனவே அனுப்பப்பட்டதாகக் குறிக்கப்பட்டுள்ளது."
            };

            const errorMessage =
                typeof result.detail === "string"
                    ? (isTamil
                        ? errorTranslations[result.detail] || result.detail
                        : result.detail)
                    : "Reminder update failed";

            throw new Error(errorMessage);
        }

        alert(
            isTamil
                ? "நினைவூட்டல் வெற்றிகரமாக அனுப்பப்பட்டதாகக் குறிக்கப்பட்டது!"
                : "Reminder marked as sent successfully!"
        );

        await loadReminders();
        await loadDashboard();

    } catch (error) {
        console.error("Reminder update error:", error);

        alert(
            isTamil
                ? error.message || "நினைவூட்டலைப் புதுப்பிக்க முடியவில்லை."
                : error.message
        );
    }
}

window.markReminderAsSent = markReminderAsSent;
async function generateReminders(type) {

    const isTamil = currentLanguage === "ta";

    try {
        const response = await fetch(
            `${API_URL}/reminders/generate/${type}`,
            {
                method: "POST"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : JSON.stringify(result.detail)
            );
        }

        alert(
            isTamil
                ? `நினைவூட்டல்கள் உருவாக்கப்பட்டன!\nஉருவாக்கப்பட்ட நினைவூட்டல்கள்: ${result.total_reminders_created}`
                : `${result.message}\nReminders created: ${result.total_reminders_created}`
        );

        // Refresh reminders
        await loadReminders();

        // Refresh dashboard
        await loadDashboard();

    } catch (error) {
        console.error("Reminder generation error:", error);
        alert(error.message);
    }
}

window.generateReminders = generateReminders;
async function markReminderAsSent(reminderId) {

    const isTamil = currentLanguage === "ta";

    const confirmed = confirm(
        isTamil
            ? "இந்த நினைவூட்டல் அனுப்பப்பட்டதாகக் குறிக்க விரும்புகிறீர்களா?"
            : "Are you sure you want to mark this reminder as sent?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/reminders/${reminderId}/send`,
            {
                method: "PUT"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : JSON.stringify(result.detail)
            );
        }

        alert(
            isTamil
                ? "நினைவூட்டல் வெற்றிகரமாக அனுப்பப்பட்டதாகக் குறிக்கப்பட்டது."
                : result.message
        );

        // Refresh reminders
        await loadReminders();

        // Refresh dashboard
        await loadDashboard();

    } catch (error) {
        console.error("Reminder update error:", error);
        alert(error.message);
    }
}

window.markReminderAsSent = markReminderAsSent;
// LOAD FINANCE ACCOUNTS FOR PAYMENT FORM

async function loadPaymentAccounts() {
    const dropdown = document.getElementById("payment-account");
    const isTamil = currentLanguage === "ta";

    if (!dropdown) {
        console.error("Payment account dropdown not found.");
        return;
    }

    dropdown.innerHTML = `
        <option value="">
            ${isTamil
                ? "நிதிக் கணக்கைத் தேர்ந்தெடுக்கவும்"
                : "Choose a finance account"}
        </option>
    `;

    try {
        const [accountResponse, customerResponse] = await Promise.all([
            fetch(`${API_URL}/finance/`),
            fetch(`${API_URL}/customers/`)
        ]);

        if (!accountResponse.ok || !customerResponse.ok) {
            throw new Error("Could not load finance accounts.");
        }

        const accounts = await accountResponse.json();
        const customers = await customerResponse.json();

        if (!accounts.length) {
            dropdown.innerHTML = `
                <option value="">
                    ${isTamil
                        ? "நிதிக் கணக்குகள் எதுவும் இல்லை"
                        : "No finance accounts available"}
                </option>
            `;
            return;
        }

        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.name;
        });

        const statusTranslations = {
            "Pending": "நிலுவையில்",
            "Partially Paid": "பகுதியளவு செலுத்தப்பட்டது",
            "Overdue": "காலாவதியானது",
            "Paid": "முழுமையாக செலுத்தப்பட்டது"
        };

        const options = await Promise.all(
            accounts.map(async account => {
                const customerName =
                    customerMap[account.customer_id] || "Unknown Customer";

                const statusResponse = await fetch(
                    `${API_URL}/finance/${account.id}/status`
                );

                if (!statusResponse.ok) {
                    return `
                        <option value="${account.id}" disabled>
                            ${isTamil
                                ? `கணக்கு #${account.id} - மீதித் தொகை கிடைக்கவில்லை`
                                : `Account #${account.id} - Balance unavailable`}
                        </option>
                    `;
                }

                const status = await statusResponse.json();
                const balance = Number(status.remaining_balance);

                if (!Number.isFinite(balance)) {
                    return "";
                }

                const paymentStatus =
                    status.payment_status || "Unknown";

                const displayStatus = isTamil
                    ? (statusTranslations[paymentStatus] || paymentStatus)
                    : paymentStatus;

                const label = isTamil
                    ? `கணக்கு #${account.id} - ${customerName} - மீதித் தொகை: ${formatCurrency(balance)} - ${displayStatus}`
                    : `Account #${account.id} - ${customerName} - Balance: ${formatCurrency(balance)} - ${displayStatus}`;

                return `
                    <option
                        value="${account.id}"
                        ${balance <= 0 ? "disabled" : ""}>
                        ${escapeHTML(label)}
                    </option>
                `;
            })
        );

        dropdown.innerHTML = `
            <option value="">
                ${isTamil
                    ? "நிதிக் கணக்கைத் தேர்ந்தெடுக்கவும்"
                    : "Choose a finance account"}
            </option>

            ${options.join("")}
        `;

    } catch (error) {
        console.error("Payment account loading error:", error);

        dropdown.innerHTML = `
            <option value="">
                ${isTamil
                    ? "கணக்குகளை ஏற்ற முடியவில்லை"
                    : "Unable to load finance accounts"}
            </option>
        `;
    }
}

window.loadPaymentAccounts = loadPaymentAccounts;

// PHASE 17 - PROFESSIONAL PDF REPORT DOWNLOADS

async function downloadReportPDF(endpoint, fileName) {
    const isTamil = currentLanguage === "ta";
    const message = document.getElementById("report-message");

    try {
        if (message) {
            message.textContent = isTamil
                ? "PDF அறிக்கை உருவாக்கப்படுகிறது..."
                : "Generating PDF report...";
            message.style.color = "#2563eb";
        }

        const response = await fetch(`${API_URL}${endpoint}`);

        if (!response.ok) {
            let errorMessage = "Could not generate PDF report.";

            try {
                const errorData = await response.json();
                errorMessage =
                    errorData.detail || errorMessage;
            } catch {
                // Keep the default error message.
            }

            throw new Error(errorMessage);
        }

        const pdfBlob = await response.blob();

        if (pdfBlob.size === 0) {
            throw new Error("The generated PDF is empty.");
        }

        const pdfURL = URL.createObjectURL(pdfBlob);

        const downloadLink = document.createElement("a");
        downloadLink.href = pdfURL;
        downloadLink.download = fileName;

        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        URL.revokeObjectURL(pdfURL);

        if (message) {
            message.textContent = isTamil
                ? "PDF அறிக்கை வெற்றிகரமாக பதிவிறக்கம் செய்யப்பட்டது!"
                : "PDF report downloaded successfully!";
            message.style.color = "green";
        }

    } catch (error) {
        console.error("PDF report download error:", error);

        if (message) {
            message.textContent = error.message;
            message.style.color = "red";
        } else {
            alert(error.message);
        }
    }
}


// Financial Summary PDF
async function downloadReport(type) {
    const reports = {
        summary: {
            endpoint: "/reports/summary/pdf",
            fileName: "FinTrack_Financial_Summary.pdf"
        },

        payments: {
            endpoint: "/reports/payments/pdf",
            fileName: "FinTrack_Payment_History.pdf"
        },

        overdue: {
            endpoint: "/reports/overdue/pdf",
            fileName: "FinTrack_Overdue_Accounts.pdf"
        }
    };

    const report = reports[type];

    if (!report) {
        alert("Invalid report type.");
        return;
    }

    await downloadReportPDF(
        report.endpoint,
        report.fileName
    );
}


// Customer-wise Financial PDF
async function downloadCustomerReport() {
    const isTamil = currentLanguage === "ta";

    const customerInput =
        document.getElementById("report-customer-id");

    if (!customerInput) {
        alert("Customer ID input was not found.");
        return;
    }

    const customerId = customerInput.value.trim();

    if (!customerId || !/^[1-9]\d*$/.test(customerId)) {
        alert(
            isTamil
                ? "சரியான வாடிக்கையாளர் எண்ணை உள்ளிடவும்."
                : "Please enter a valid Customer ID."
        );
        return;
    }

    await downloadReportPDF(
        `/reports/customer/${encodeURIComponent(customerId)}/pdf`,
        `FinTrack_Customer_${customerId}_Report.pdf`
    );
}


// Make functions available to HTML buttons
window.downloadReport = downloadReport;
window.downloadCustomerReport = downloadCustomerReport;
window.loadPaymentAccounts = loadPaymentAccounts;
// ======================================
// PHASE 18 - ADVANCED DASHBOARD CHARTS
// ======================================

let paymentOverviewChart = null;
let monthlyCollectionsChart = null;
let accountStatusChart = null;


// 1. PAYMENT OVERVIEW CHART
async function loadPaymentOverviewChart() {

    try {
        const response = await fetch(`${API_URL}/dashboard/summary`);

        if (!response.ok) {
            throw new Error("Unable to load payment overview");
        }

        const data = await response.json();

        const canvas = document.getElementById("paymentOverviewChart");

        if (!canvas) return;

        if (paymentOverviewChart) {
            paymentOverviewChart.destroy();
        }

        paymentOverviewChart = new Chart(canvas, {
            type: "doughnut",

            data: {
                labels: ["Collected", "Pending"],

                datasets: [{
                    data: [
                        Number(data.total_payments_collected) || 0,
                        Number(data.total_pending_balance) || 0
                    ],

                    backgroundColor: ["#0F766E", "#F59E0B"],
                    hoverOffset: 10,
                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "72%",

                plugins: {
                    legend: {
                        position: "bottom"
                    },

                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.label + ": " +
                                    new Intl.NumberFormat("en-IN", {
                                        style: "currency",
                                        currency: "INR"
                                    }).format(context.raw);
                            }
                        }
                    }
                }
            }
        });

    } catch (error) {
        console.error("Payment overview chart error:", error);
    }
}
// 2. MONTHLY COLLECTIONS CHART
async function loadMonthlyCollectionsChart() {

    try {
        const response = await fetch(`${API_URL}/payments/`);

        if (!response.ok) {
            throw new Error("Unable to load monthly collections");
        }

        const payments = await response.json();

        const monthlyTotals = {};

        payments.forEach(payment => {
            const date = new Date(payment.payment_date);

            if (isNaN(date.getTime())) return;

            const monthKey =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

            monthlyTotals[monthKey] =
                (monthlyTotals[monthKey] || 0) +
                Number(payment.amount || 0);
        });

        const sortedMonths = Object.keys(monthlyTotals).sort();

        const labels = sortedMonths.map(month => {
            const [year, monthNumber] = month.split("-");
            return new Date(Number(year), Number(monthNumber) - 1)
                .toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric"
                });
        });

        const canvas =
            document.getElementById("monthlyCollectionsChart");

        if (!canvas) return;

        if (monthlyCollectionsChart) {
            monthlyCollectionsChart.destroy();
        }

        monthlyCollectionsChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: labels,

                datasets: [{
                    label: "Monthly Collection (₹)",
                    data: sortedMonths.map(month => monthlyTotals[month]),
                    backgroundColor: "#2563EB",
hoverBackgroundColor: "#1D4ED8",
borderRadius: 10,
borderSkipped: false
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                scales: {
                    y: {
                        beginAtZero: true
                    }
                },

                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });

    } catch (error) {
        console.error("Monthly collections chart error:", error);
    }
}

// 3. ACCOUNT STATUS CHART
async function loadAccountStatusChart() {

    try {
        const response = await fetch(`${API_URL}/finance/`);

        if (!response.ok) {
            throw new Error("Unable to load finance accounts");
        }

        const accounts = await response.json();

        // Get the actual status of each account
        const statuses = await Promise.all(
            accounts.map(async (account) => {

                try {
                    const statusResponse = await fetch(
                        `${API_URL}/finance/${account.id}/status`
                    );

                    if (!statusResponse.ok) return "Unknown";

                    const statusData = await statusResponse.json();

                    return statusData.payment_status ||
                           statusData.status ||
                           account.status ||
                           "Unknown";

                } catch (error) {
                    return "Unknown";
                }
            })
        );

        // Count accounts in each status
        const counts = {
            "Pending": 0,
            "Partially Paid": 0,
            "Overdue": 0,
            "Paid": 0,
            "Unknown": 0
        };

        statuses.forEach(status => {
            if (Object.prototype.hasOwnProperty.call(counts, status)) {
                counts[status]++;
            } else {
                counts["Unknown"]++;
            }
        });

        const visibleStatuses = Object.entries(counts)
            .filter(([status, count]) => count > 0);

        const canvas = document.getElementById("accountStatusChart");

        if (!canvas) return;

        if (accountStatusChart) {
            accountStatusChart.destroy();
        }

        accountStatusChart = new Chart(canvas, {
            type: "doughnut",

            data: {
                labels: visibleStatuses.map(([status]) => status),

                datasets: [{
                    data: visibleStatuses.map(([, count]) => count),

                   backgroundColor: [
    "#F59E0B",  // Pending
    "#2563EB",  // Partially Paid
    "#DC2626",  // Overdue
    "#0F766E",  // Paid
    "#94A3B8"   // Unknown
],
hoverOffset: 10,
borderWidth: 2,
borderColor: "#FFFFFF"

                    
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });

    } catch (error) {
        console.error("Account status chart error:", error);
    }
}

// ==========================================
// PHASE 19 - EMPLOYEE MANAGEMENT
// ==========================================

window.employeeRecords = [];
window.editingEmployeeId = null;


// 1. REGISTER / UPDATE EMPLOYEE

async function submitEmployee(event) {
    event.preventDefault();

    const message = document.getElementById("employee-message");
    const isTamil = currentLanguage === "ta";

    const employeeData = {
        name: document.getElementById("employee-name").value.trim(),
        phone: document.getElementById("employee-phone").value.trim(),
        email: document.getElementById("employee-email").value.trim() || null,
        designation: document.getElementById("employee-designation").value.trim(),
        department: document.getElementById("employee-department").value.trim() || null,
        joining_date: document.getElementById("employee-joining-date").value,
        status: document.getElementById("employee-status").value
    };

    const employeeId = window.editingEmployeeId;

    const url = employeeId
        ? `${API_URL}/employees/${employeeId}`
        : `${API_URL}/employees/`;

    const method = employeeId ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(employeeData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Employee operation failed");
        }

        message.textContent = employeeId
            ? (isTamil ? "பணியாளர் விவரங்கள் புதுப்பிக்கப்பட்டன!" : "Employee updated successfully!")
            : (isTamil ? "பணியாளர் வெற்றிகரமாகப் பதிவு செய்யப்பட்டார்!" : "Employee registered successfully!");

        message.style.color = "green";

        document.getElementById("employee-form").reset();

        window.editingEmployeeId = null;

        const submitButton = document.querySelector(
            "#employee-form button[type='submit']"
        );

        submitButton.textContent = isTamil
            ? "பணியாளரைப் பதிவு செய்யவும்"
            : "Register Employee";

        await loadEmployees();

    } catch (error) {
        message.textContent = isTamil
            ? "பிழை: " + error.message
            : "Error: " + error.message;

        message.style.color = "red";

        console.error("Employee save error:", error);
    }
}


// 2. LOAD EMPLOYEES

async function loadEmployees() {

    const container = document.getElementById("employee-content");
    const isTamil = currentLanguage === "ta";

    container.textContent = isTamil
        ? "பணியாளர்கள் ஏற்றப்படுகின்றனர்..."
        : "Loading employees...";

    try {
        const response = await fetch(`${API_URL}/employees/`);

        if (!response.ok) {
            throw new Error("Unable to load employees");
        }

        window.employeeRecords = await response.json();

        // Update Employee Statistics
        const total = window.employeeRecords.length;

        const active = window.employeeRecords.filter(
            employee => employee.status === "Active"
        ).length;

        const inactive = window.employeeRecords.filter(
            employee => employee.status === "Inactive"
        ).length;

        document.getElementById("total-employees").textContent = total;
        document.getElementById("active-employees").textContent = active;
        document.getElementById("inactive-employees").textContent = inactive;

        // Render Employee Directory
        renderEmployees(window.employeeRecords);

    } catch (error) {

        console.error("Employee loading error:", error);

        container.textContent = isTamil
            ? "பணியாளர் விவரங்களை ஏற்ற முடியவில்லை."
            : "Unable to load employee details.";
    }
}

// 3. DISPLAY EMPLOYEE DIRECTORY

function renderEmployees(employees) {

    const container = document.getElementById("employee-content");
    const isTamil = currentLanguage === "ta";

    if (!employees.length) {
        container.textContent = isTamil
            ? "பணியாளர்கள் எவரும் இல்லை."
            : "No employees found.";
        return;
    }

    container.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                       
<th data-en="Employee ID" data-ta="பணியாளர் எண்">Employee ID</th>
<th data-en="Name" data-ta="பெயர்">Name</th>
<th data-en="Phone" data-ta="தொலைபேசி">Phone</th>
<th data-en="Email" data-ta="மின்னஞ்சல்">Email</th>
<th data-en="Designation" data-ta="பதவி">Designation</th>
<th data-en="Department" data-ta="துறை">Department</th>
<th data-en="Joining Date" data-ta="சேர்ந்த தேதி">Joining Date</th>
<th data-en="Status" data-ta="நிலை">Status</th>
<th data-en="Actions" data-ta="செயல்கள்">Actions</th>

                    </tr>
                </thead>

                <tbody>
                    ${employees.map(employee => `
                        <tr>
                            <td>#${employee.id}</td>
                            <td>${escapeHTML(employee.name)}</td>
                            <td>${escapeHTML(employee.phone)}</td>
                            <td>${escapeHTML(employee.email || "-")}</td>
                            <td>${escapeHTML(employee.designation)}</td>
                            <td>${escapeHTML(employee.department || "-")}</td>
                            <td>${escapeHTML(employee.joining_date)}</td>
                            <td>
    <span class="employee-status-badge ${
        employee.status === "Active" ? "status-active" : "status-inactive"
    }">
       ${currentLanguage === "ta"
    ? (employee.status === "Active" ? "செயலில்" : "செயலற்றது")
    : escapeHTML(employee.status)}
    </span>
</td>

                            <td>
                                <button
                                    type="button"
                                    class="employee-edit-btn"
                                    onclick="editEmployee(${employee.id})">
                                    ${isTamil ? "திருத்து" : "Edit"}
                                </button>

                                <button
                                    type="button"
                                    class="employee-delete-btn"
                                    onclick="deleteEmployee(${employee.id})">
                                    ${isTamil ? "நீக்கு" : "Delete"}
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}


// 4. SEARCH EMPLOYEES

function filterEmployees() {

    const searchValue = document
        .getElementById("employee-search")
        .value.toLowerCase()
        .trim();

    const filteredEmployees = window.employeeRecords.filter(employee => {

        return [
            employee.name,
            employee.phone,
            employee.email,
            employee.designation,
            employee.department,
            employee.status
        ].some(value =>
            String(value || "").toLowerCase().includes(searchValue)
        );

    });

    renderEmployees(filteredEmployees);
}



// 5. EDIT EMPLOYEE

function editEmployee(employeeId) {

    const isTamil = currentLanguage === "ta";

    const employee = window.employeeRecords.find(
        item => item.id === employeeId
    );

    if (!employee) {
        alert(
            isTamil
                ? "பணியாளர் விவரங்கள் கிடைக்கவில்லை."
                : "Employee details not found."
        );
        return;
    }

    window.editingEmployeeId = employeeId;

    document.getElementById("employee-name").value = employee.name;
    document.getElementById("employee-phone").value = employee.phone;
    document.getElementById("employee-email").value = employee.email || "";
    document.getElementById("employee-designation").value = employee.designation;
    document.getElementById("employee-department").value = employee.department || "";
    document.getElementById("employee-joining-date").value = employee.joining_date;
    document.getElementById("employee-status").value = employee.status;

    const submitButton = document.querySelector(
        "#employee-form button[type='submit']"
    );

    submitButton.textContent = isTamil
        ? "பணியாளர் விவரங்களைப் புதுப்பிக்கவும்"
        : "Update Employee";

    document.getElementById("employee-form").scrollIntoView({
        behavior: "smooth"
    });
}

// 6. DELETE EMPLOYEE

async function deleteEmployee(employeeId) {

    const isTamil = currentLanguage === "ta";

    const confirmed = confirm(
        isTamil
            ? "இந்தப் பணியாளரை நீக்க விரும்புகிறீர்களா?"
            : "Are you sure you want to delete this employee?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/employees/${employeeId}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to delete employee");
        }

        alert(
            isTamil
                ? "பணியாளர் நீக்கப்பட்டார்."
                : "Employee deleted successfully."
        );

        await loadEmployees();

    } catch (error) {

        alert(
            isTamil
                ? "பிழை: " + error.message
                : "Error: " + error.message
        );

        console.error("Employee deletion error:", error);
    }
}
