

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

    if (selectedSection) {
        selectedSection.classList.add("active");
        // Load extension requests
if (sectionId === "extensions") {
    loadExtensions();
}

// Load reminders
if (sectionId === "reminders") {
    loadReminders();
}

        const pageName = document.getElementById("page-name");

        if (pageName) {
            pageName.textContent =
                selectedSection.querySelector("h1")?.textContent || "Dashboard";
        }

        // Load customers and finance accounts
        if (sectionId === "finance") {
            loadFinanceCustomers();
            loadFinanceAccounts();
        }

        // Load customer directory
        if (sectionId === "customers") {
            loadCustomers();
        }
        // Load payment information
        if (sectionId === "payments") {
            loadPaymentAccounts();
            loadPayments();
        }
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

    if (!customers.length) {
        container.textContent = "No customers found.";
        return;
    }

    container.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Address</th>
                        <th>Actions</th>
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
                                 <button class="edit-btn" onclick="editCustomer(${customer.id})">
                                 Edit
                                  </button>

                                <button class="delete-btn" onclick="deleteCustomer(${customer.id})">
                                  Delete
                                   </button>
                                </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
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


async function loadFinanceAccounts() {
    const container = document.getElementById("finance-content");
    container.textContent = "Loading finance accounts...";

    try {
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
            container.textContent = "No finance accounts found.";
            return;
        }

        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.name;
        });

        const accountDetails = await Promise.all(
            accounts.map(async account => {
                try {
                    const [calculationResponse, statusResponse] =
                        await Promise.all([
                            fetch(`${API_URL}/finance/${account.id}/calculation`),
                            fetch(`${API_URL}/finance/${account.id}/status`)
                        ]);

                    if (!calculationResponse.ok || !statusResponse.ok) {
                        throw new Error("Could not load account details");
                    }

                    const calculation = await calculationResponse.json();
                    const status = await statusResponse.json();

                    return { account, calculation, status };

                } catch (error) {
                    console.error(error);
                    return { account, calculation: null, status: null };
                }
            })
        );

        // Save account information for the View Details button
        window.financeAccountDetails = accountDetails.map(item => ({
            ...item,
            customerName:
                customerMap[item.account.customer_id] || "Unknown Customer"
        }));

        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Account ID</th>
                            <th>Customer</th>
                            <th>Principal</th>
                            <th>Interest Rate</th>
                            <th>Interest Amount</th>
                            <th>Total Repayment</th>
                            <th>Paid</th>
                            <th>Balance</th>
                            <th>Due Date</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${accountDetails.map(item => {
                            const account = item.account;
                            const calculation = item.calculation;
                            const status = item.status;

                            const interestAmount = calculation
                                ? (calculation.interest_amount ??
                                   calculation.interest ?? 0)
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
                            const accountStatus = status
                                ? status.payment_status
                                : account.status;

                            return `
                                <tr>
                                    <td>#${account.id}</td>
                                    <td>${escapeHTML(
                                        customerMap[account.customer_id] ||
                                        "Unknown Customer"
                                    )}</td>
                                    <td>${formatCurrency(account.principal_amount)}</td>
                                    <td>${account.interest_rate}%</td>
                                    <td>${formatCurrency(interestAmount)}</td>
                                    <td>${formatCurrency(totalRepayment)}</td>
                                    <td>${formatCurrency(paidAmount)}</td>
                                    <td>${formatCurrency(remainingBalance)}</td>
                                    <td>${escapeHTML(account.due_date)}</td>
                                    <td>${escapeHTML(accountStatus)}</td>
                                    <td>
                                        <button
                                            class="primary-btn"
                                            onclick="viewFinanceAccountDetails(${account.id})">
                                            View Details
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

    } catch (error) {
        console.error("Finance account loading error:", error);
        container.textContent = error.message;
    }
}

// PAYMENTS

async function loadPayments() {
    const container = document.getElementById("payment-content");
    container.textContent = "Loading payments...";

    try {
        const response = await fetch(`${API_URL}/payments/`);

        if (!response.ok) {
            throw new Error("Could not load payments");
        }

        const payments = await response.json();

        if (!payments.length) {
            container.textContent = "No payments found.";
            return;
        }

        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Payment ID</th>
                            <th>Account ID</th>
                            <th>Receipt</th>
                            <th>Amount</th>
                            <th>Date</th>
                            <th>Method</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${payments.map(payment => `
                            <tr>
                                <td>${payment.payment_id}</td>
                                <td>${payment.account_id}</td>
                                <td>${escapeHTML(payment.receipt_number || "—")}</td>
                                <td>
                                    <strong>${formatCurrency(payment.amount)}</strong>
                                </td>
                                <td>${escapeHTML(payment.payment_date)}</td>
                                <td>${escapeHTML(payment.payment_method)}</td>
                                <td>
                                    <button
                                        type="button"
                                        class="primary-btn"
                                        onclick="downloadPaymentReceipt(${payment.payment_id})">
                                        Download PDF
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        container.textContent = error.message;
    }
}

// EXTENSION REQUESTS

async function loadExtensions() {
    const container = document.getElementById("extension-content");
    container.textContent = "Loading extension requests...";

    try {
        const response = await fetch(`${API_URL}/extensions/pending`);

        if (!response.ok) {
            throw new Error("Could not load extension requests");
        }

        const requests = await response.json();

        if (!requests.length) {
            container.textContent = "No pending extension requests.";
            return;
        }

        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Request ID</th>
                            <th>Account ID</th>
                            <th>Reason</th>
                            <th>Requested Due Date</th>
                            <th>Request Date</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${requests.map(request => `
                            <tr>
                                <td>#${request.id}</td>
                                <td>#${request.account_id}</td>
                                <td>${escapeHTML(request.reason)}</td>
                                <td>${escapeHTML(request.requested_due_date)}</td>
                                <td>${escapeHTML(request.request_date || "—")}</td>
                                <td>${escapeHTML(request.status)}</td>

                                <td>
                                    <button
                                        type="button"
                                        class="primary-btn"
                                        onclick="approveExtension(${request.id})">
                                        Approve
                                    </button>

                                    <button
                                        type="button"
                                        class="delete-btn"
                                        onclick="rejectExtension(${request.id})">
                                        Reject
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Extension loading error:", error);
        container.textContent = error.message;
    }
}


async function loadReminders() {
    const container = document.getElementById("reminder-content");
    container.textContent = "Loading reminders...";

    try {
        const response = await fetch(`${API_URL}/reminders/`);

        if (!response.ok) {
            throw new Error("Could not load reminders");
        }

        const reminders = await response.json();

        container.innerHTML = `
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:20px;">

                <button type="button"
                    class="primary-btn"
                    onclick="generateReminders('upcoming')">
                    Generate Upcoming Reminders
                </button>

                <button type="button"
                    class="primary-btn"
                    onclick="generateReminders('overdue')">
                    Generate Overdue Reminders
                </button>

            </div>

            ${reminders.length === 0
                ? "<p>No reminders found.</p>"
                : `
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Reminder ID</th>
                                    <th>Account ID</th>
                                    <th>Type</th>
                                    <th>Message</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${reminders.map(reminder => `
                                    <tr>
                                        <td>#${reminder.id}</td>
                                        <td>#${reminder.account_id}</td>
                                        <td>${escapeHTML(reminder.reminder_type)}</td>
                                        <td>${escapeHTML(reminder.message)}</td>
                                        <td>${escapeHTML(reminder.reminder_date)}</td>
                                        <td>${escapeHTML(reminder.status)}</td>

                                        <td>
                                            ${reminder.status === "Pending" && !reminder.is_sent
                                                ? `
                                                    <button
                                                        type="button"
                                                        class="primary-btn"
                                                        onclick="markReminderAsSent(${reminder.id})">
                                                        Mark as Sent
                                                    </button>
                                                `
                                                : "—"
                                            }
                                        </td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                `
            }
        `;

    } catch (error) {
        console.error("Reminder loading error:", error);
        container.textContent = error.message;
    }
}

// CUSTOMER PORTAL

async function loadCustomerPortal() {
    const customerId = document.getElementById("portal-customer-id").value;
    const container = document.getElementById("portal-content");

    if (!customerId || Number(customerId) <= 0) {
        container.textContent = "Please enter a valid customer ID.";
        return;
    }

    container.textContent = "Loading customer account...";

    try {
        const response = await fetch(
            `${API_URL}/portal/customer/${encodeURIComponent(customerId)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Customer not found");
        }

        const customer = data.customer;
        const accounts = data.finance_accounts || [];

        container.innerHTML = `
            <div class="panel">
                <h3>Customer Profile</h3>

                <div class="overview-item">
                    <span>Customer ID</span>
                    <strong>${customer.customer_id}</strong>
                </div>

                <div class="overview-item">
                    <span>Customer Name</span>
                    <strong>${escapeHTML(customer.name)}</strong>
                </div>

                <div class="overview-item">
                    <span>Phone</span>
                    <strong>${escapeHTML(customer.phone)}</strong>
                </div>

                <div class="overview-item">
                    <span>Email</span>
                    <strong>${escapeHTML(customer.email || "Not provided")}</strong>
                </div>

                <div class="overview-item">
                    <span>Address</span>
                    <strong>${escapeHTML(customer.address || "Not provided")}</strong>
                </div>

                <div class="overview-item">
                    <span>Total Finance Accounts</span>
                    <strong>${data.total_finance_accounts}</strong>
                </div>
            </div>

            ${accounts.length === 0
                ? "<p>No finance accounts found.</p>"
                : accounts.map(account => {

                    const payments = account.payment_history || [];
                    const extensions = account.extension_history || [];

                    return `
                        <div class="panel" style="margin-top:20px;">

                            <h3>Finance Account #${account.account_id}</h3>

                            <div class="overview-item">
                                <span>Principal Amount</span>
                                <strong>${formatCurrency(account.principal_amount)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Interest Rate</span>
                                <strong>${account.interest_rate}%</strong>
                            </div>

                            <div class="overview-item">
                                <span>Payment Frequency</span>
                                <strong>${escapeHTML(account.payment_frequency)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Total Repayment</span>
                                <strong>${formatCurrency(account.total_repayment)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Amount Paid</span>
                                <strong>${formatCurrency(account.total_paid)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Remaining Balance</span>
                                <strong>${formatCurrency(account.remaining_balance)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Agreement Date</span>
                                <strong>${escapeHTML(account.agreement_date)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Due Date</span>
                                <strong>${escapeHTML(account.due_date)}</strong>
                            </div>

                            <div class="overview-item">
                                <span>Payment Status</span>
                                <strong>${escapeHTML(account.payment_status || "Unavailable")}</strong>
                            </div>

                            <hr>

                            <h3>Payment History</h3>

                            ${payments.length === 0
                                ? "<p>No payments recorded for this account.</p>"
                                : `
                                    <div class="table-container">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Payment ID</th>
                                                    <th>Receipt</th>
                                                    <th>Amount</th>
                                                    <th>Date</th>
                                                    <th>Method</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                ${payments.map(payment => `
                                                    <tr>
                                                        <td>#${payment.payment_id}</td>
                                                        <td>${escapeHTML(payment.receipt_number || "—")}</td>
                                                        <td>${formatCurrency(payment.amount)}</td>
                                                        <td>${escapeHTML(payment.payment_date)}</td>
                                                        <td>${escapeHTML(payment.payment_method)}</td>
                                                        <td>
                                                            <button
                                                                type="button"
                                                                class="primary-btn"
                                                                onclick="downloadPaymentReceipt(${Number(payment.payment_id)})">
                                                                Download Receipt
                                                            </button>
                                                        </td>
                                                    </tr>
                                                `).join("")}
                                            </tbody>
                                        </table>
                                    </div>
                                `
                            }

                            <hr>

                            <h3>Extension Request History</h3>

                            ${extensions.length === 0
                                ? "<p>No extension requests found.</p>"
                                : `
                                    <div class="table-container">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Request ID</th>
                                                    <th>Reason</th>
                                                    <th>Requested Due Date</th>
                                                    <th>Request Date</th>
                                                    <th>Status</th>
                                                    <th>Employee Remarks</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                ${extensions.map(extension => `
                                                    <tr>
                                                        <td>#${extension.request_id}</td>
                                                        <td>${escapeHTML(extension.reason)}</td>
                                                        <td>${escapeHTML(extension.requested_due_date)}</td>
                                                        <td>${escapeHTML(extension.request_date || "—")}</td>
                                                        <td>${escapeHTML(extension.status)}</td>
                                                        <td>${escapeHTML(extension.employee_remarks || "—")}</td>
                                                    </tr>
                                                `).join("")}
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
        container.textContent = error.message;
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

document.getElementById("language-toggle").addEventListener("click", function () {
    currentLanguage = currentLanguage === "en" ? "ta" : "en";

    navLinks.forEach(link => {
        const section = link.dataset.section;
        link.lastChild.textContent = " " + translations[currentLanguage][section];
    });

    this.textContent = currentLanguage === "en" ? "EN / தமிழ்" : "தமிழ் / EN";

    const activeLink = document.querySelector(".nav-link.active");

    if (activeLink) {
        const section = activeLink.dataset.section;
        document.getElementById("page-name").textContent =
            translations[currentLanguage][section];
    }
});

// Initial page load
document.addEventListener("DOMContentLoaded", function () {
    checkBackend();
    loadDashboard();

    // Refresh backend status every 30 seconds
    setInterval(checkBackend, 30000);
});
console.log("FINTRACK JAVASCRIPT FINISHED");

async function submitCustomer(event) {
    event.preventDefault();

    const customerData = {
        name: document.getElementById("customer-name").value.trim(),
        phone: document.getElementById("customer-phone").value.trim(),
        email: document.getElementById("customer-email").value.trim() || null,
        address: document.getElementById("customer-address").value.trim() || null
    };

    const message = document.getElementById("customer-message");
    const submitButton = event.target.querySelector('button[type="submit"]');

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Registering...";

        const response = await fetch(`${API_URL}/customers/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(customerData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Customer registration failed");
        }

        message.textContent = "Customer registered successfully!";
        message.style.color = "green";

        document.getElementById("customer-form").reset();

        await loadCustomers();
        await loadDashboard();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Register Customer";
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



async function submitFinanceAccount(event) {
    event.preventDefault();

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

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Creating...";

        const response = await fetch(`${API_URL}/finance/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(accountData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Finance account creation failed");
        }

        message.textContent = "Finance account created successfully!";
        message.style.color = "green";

        document.getElementById("finance-form").reset();

        await loadFinanceAccounts();
        await loadDashboard();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Finance Account";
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

async function loadPaymentAccounts() {
    const dropdown = document.getElementById("payment-account");

    dropdown.innerHTML = `
        <option value="">Loading finance accounts...</option>
    `;

    try {
        const [accountResponse, customerResponse] = await Promise.all([
            fetch(`${API_URL}/finance/`),
            fetch(`${API_URL}/customers/`)
        ]);

        if (!accountResponse.ok || !customerResponse.ok) {
            throw new Error("Could not load finance accounts");
        }

        const accounts = await accountResponse.json();
        const customers = await customerResponse.json();

        if (!accounts.length) {
            dropdown.innerHTML = `
                <option value="">No finance accounts available</option>
            `;
            return;
        }

        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.name;
        });

        const options = await Promise.all(
            accounts.map(async account => {
                const customerName =
                    customerMap[account.customer_id] || "Unknown Customer";

                try {
                    const response = await fetch(
                        `${API_URL}/finance/${account.id}/status`
                    );

                    if (!response.ok) {
                        throw new Error("Could not load account balance");
                    }

                    const status = await response.json();
                    const balance = Number(status.remaining_balance);
                    const paymentStatus = status.payment_status;

                    if (!Number.isFinite(balance)) {
                        throw new Error("Invalid account balance");
                    }

                    const isPaid = balance <= 0;

                    return `
                        <option value="${account.id}" ${isPaid ? "disabled" : ""}>
                            Account #${account.id} -
                            ${escapeHTML(customerName)} -
                            Balance: ${formatCurrency(balance)} -
                            ${escapeHTML(paymentStatus)}
                        </option>
                    `;

                } catch (error) {
                    console.error(
                        `Account ${account.id}:`,
                        error
                    );

                    return `
                        <option value="${account.id}" disabled>
                            Account #${account.id} -
                            ${escapeHTML(customerName)} -
                            Balance unavailable
                        </option>
                    `;
                }
            })
        );

        dropdown.innerHTML = `
            <option value="">Choose a finance account</option>
            ${options.join("")}
        `;

    } catch (error) {
        console.error("Payment account loading error:", error);

        dropdown.innerHTML = `
            <option value="">Unable to load finance accounts</option>
        `;
    }
}

window.loadPaymentAccounts = loadPaymentAccounts;

async function submitPayment(event) {
    event.preventDefault();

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

    if (!paymentData.account_id || paymentData.amount <= 0) {
        message.textContent = "Please select an account and enter a valid amount.";
        message.style.color = "red";
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Recording Payment...";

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

    let errorMessage = "Payment recording failed";

    if (Array.isArray(result.detail)) {
        errorMessage = result.detail.map(item => {
            const field = item.loc?.slice(1).join(".") || "Field";
            return `${field}: ${item.msg}`;
        }).join("; ");
    } else if (typeof result.detail === "string") {
        errorMessage = result.detail;
    } else if (result.detail) {
        errorMessage = JSON.stringify(result.detail);
    }

    throw new Error(errorMessage);
}


        message.textContent =
            `Payment recorded successfully! Receipt: ${result.receipt_number}`;

        message.style.color = "green";

        document.getElementById("payment-form").reset();

        // Refresh payment and finance information
        await loadPayments();
        await loadPaymentAccounts();
        await loadDashboard();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Record Payment";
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


async function decideExtension(requestId, decision) {

    const remarks = prompt(
        `Enter employee remarks for ${decision} decision (minimum 3 characters):`
    );

    if (remarks === null) {
        return;
    }

    if (remarks.trim().length < 3) {
        alert("Employee remarks must contain at least 3 characters.");
        return;
    }

    const action = decision.toLowerCase();

    try {
        const response = await fetch(
            `${API_URL}/extensions/${requestId}/${action}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    employee_remarks: remarks.trim()
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            let errorMessage = "Extension decision failed";

            if (typeof result.detail === "string") {
                errorMessage = result.detail;
            } else if (result.detail) {
                errorMessage = JSON.stringify(result.detail);
            }

            throw new Error(errorMessage);
        }

        alert(result.message);

        // Refresh extension requests
        await loadExtensions();

        // Refresh dashboard information
        await loadDashboard();

        // An approval changes the account due date
        if (decision === "approve") {
            await loadFinanceAccounts();
        }

    } catch (error) {
        console.error("Extension decision error:", error);
        alert(error.message);
    }
}

function approveExtension(requestId) {
    decideExtension(requestId, "approve");
}

function rejectExtension(requestId) {
    decideExtension(requestId, "reject");
}

window.approveExtension = approveExtension;
window.rejectExtension = rejectExtension;


async function generateReminders(type) {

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
            `${result.message}\nReminders created: ${result.total_reminders_created}`
        );

        await loadReminders();
        await loadDashboard();

    } catch (error) {
        console.error("Reminder generation error:", error);
        alert(error.message);
    }
}

window.generateReminders = generateReminders;

async function markReminderAsSent(reminderId) {

    const confirmed = confirm(
        "Are you sure you want to mark this reminder as sent?"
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

        alert(result.message);

        await loadReminders();
        await loadDashboard();

    } catch (error) {
        console.error("Reminder update error:", error);
        alert(error.message);
    }
}

window.markReminderAsSent = markReminderAsSent;
