alert("JS loaded");
console.log("App started");

class 𝕔𝕖𝕟𝕥𝕤𝕚𝕓𝕝𝕖 {
  constructor() {
    this.transactions = this.loadTransactions();
    this.form = document.getElementById("transactionForm");
    this.transactionList = document.getElementById("transactionList");
    this.balanceElement = document.getElementById("balance");
    
    // Track the chart instance globally inside the class
    this.chart = null; 

    this.initEventListeners();
    this.renderTransactions();
    this.updateBalance();
    this.updateChart(); // Initialize graph on load
  }

  loadTransactions() {
    return JSON.parse(localStorage.getItem("transactions")) || [];
  }

  saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(this.transactions));
  }

  initEventListeners() {
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.addTransaction();
    });

    const txDateInput = document.getElementById("tx-date");
    if (txDateInput) {
      txDateInput.addEventListener("change", () => {
        const selectedDate = txDateInput.value;
        const DivContainer = document.getElementById('date-display-div');
        if (DivContainer) {
          DivContainer.innerHTML = `<div>${selectedDate}</div>`;
        }
      });
    }
  }

  clearForm() {
    document.getElementById("description").value = "";
    document.getElementById("amount").value = "";
    const txDateInput = document.getElementById("tx-date");
    if (txDateInput) txDateInput.value = "";
  }

  addTransaction() {
    const description = document.getElementById("description").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const dateInput = document.getElementById("tx-date");
    const date = dateInput ? dateInput.value : new Date().toISOString().split('T')[0];

    if (!description || isNaN(amount) || !date) {
      alert("Please provide a valid date, description and amount.");
      return;
    }

    const transaction = {
      id: Date.now(),
      date, 
      description,
      amount: type === "expense" ? -amount : amount,
      type,
    };

    this.transactions.push(transaction);
    this.saveTransactions();
    this.renderTransactions();
    this.updateBalance();
    this.updateChart(); // Refresh visualization
    this.clearForm();
  }

  renderTransactions() {
    this.transactionList.innerHTML = "";
    this.transactions
      .slice()
      .sort((a, b) => b.id - a.id)
      .forEach((transaction) => {
        const displayDate = transaction.date ? transaction.date : new Date(transaction.id).toLocaleDateString();
        
        const transactionDiv = document.createElement("div");
        transactionDiv.classList.add("transaction", transaction.type);
        transactionDiv.innerHTML = `
            <span><strong>[${displayDate}]</strong> ${transaction.description}</span>
            <span class="transaction-amount-container"
              >$${Math.abs(transaction.amount).toFixed(2)} 
              <button class="delete-btn" data-id="${transaction.id}">Delete</button>
            </span>
        `;
        this.transactionList.appendChild(transactionDiv);
      });
    this.attachDeleteEventListeners();
  }

  attachDeleteEventListeners() {
    this.transactionList.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", () => {
        this.deleteTransaction(Number(button.dataset.id));
      });
    });
  }

  deleteTransaction(id) {
    this.transactions = this.transactions.filter(
      (transaction) => transaction.id !== id
    );
    this.saveTransactions();
    this.renderTransactions();
    this.updateBalance();
    this.updateChart(); // Refresh visualization on delete
  }

  updateBalance() {
    const balance = this.transactions.reduce(
      (total, transaction) => total + transaction.amount,
      0
    );
    this.balanceElement.textContent = `Balance: $${balance.toFixed(2)}`;
    this.balanceElement.style.color = balance >= 0 ? "#2ecc71" : "#e74c3c";
  }

  // NEW METHOD: CALCULATES TOTALS AND BUILDS GRAPH
  updateChart() {
    const ctx = document.getElementById('financeChart');
    if (!ctx) return;

    // Separate math calculation totals
    let totalIncome = 0;
    let totalExpenses = 0;

    this.transactions.forEach(tx => {
      if (tx.type === 'income') totalIncome += tx.amount;
      if (tx.type === 'expense') totalExpenses += Math.abs(tx.amount);
    });

    // Destroy existing canvas render map to avoid hover rendering glitches
    if (this.chart) {
      this.chart.destroy();
    }

    // Build the Chart.js visual configuration
    this.chart = new Chart(ctx, {
      type: 'doughnut', // Renders a clean doughnut chart
      data: {
        labels: ['Income', 'Expenses'],
        datasets: [{
          data: [totalIncome, totalExpenses],
          backgroundColor: ['#2ecc71', '#e74c3c'], // Matches app core colors
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  downloadExcelReport() {
    if (this.transactions.length === 0) {
      alert("No transactions found to export!");
      return;
    }

    let csvRows = [];
    csvRows.push(["Date", "Description", "Type", "Amount ($)"].join(","));

    this.transactions.forEach((tx) => {
      const displayDate = tx.date || new Date(tx.id).toLocaleDateString();
      const escapedDesc = `"${tx.description.replace(/"/g, '""')}"`;
      const capitalizedType = tx.type.charAt(0).toUpperCase() + tx.type.slice(1);
      csvRows.push([displayDate, escapedDesc, capitalizedType, tx.amount].join(","));
    });

    const totalBalance = this.transactions.reduce((total, tx) => total + tx.amount, 0);
    csvRows.push(["TOTAL BALANCE", "", "", totalBalance].join(","));

    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "Budget_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

const App = new 𝕔𝕖𝕟𝕥𝕤𝕚𝕓𝕝𝕖();

function DownloadReport() {
  App.downloadExcelReport();
}
