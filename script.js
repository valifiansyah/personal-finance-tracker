const TRANSACTIONS_KEY = 'finance-tracker-transactions';
const THEME_KEY = 'finance-tracker-theme';

document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('.transaction-section form');
    const searchGroup = document.querySelector('.search-group');
    const balanceElement = document.querySelector('#balance');
    const incomeElement = document.querySelector('#income');
    const expenseElement = document.querySelector('#expense');
    const transactionList = document.querySelector('#transaction-list');
    const searchInput = document.querySelector('#transaction-search');
    const themeToggle = document.querySelector('#theme-toggle');

    if (!form || !searchGroup || !balanceElement || !incomeElement || !expenseElement || !transactionList || !searchInput || !themeToggle) {
        return;
    }

    const setTheme = (isDark) => {
        const theme = isDark ? 'dark' : 'light';
        const label = isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
        document.documentElement.dataset.theme = theme;
        themeToggle.textContent = isDark ? '☀' : '☾';
        themeToggle.setAttribute('aria-label', label);
        themeToggle.setAttribute('aria-pressed', String(isDark));
        themeToggle.title = label;
    };

    setTheme(localStorage.getItem(THEME_KEY) === 'dark');
    themeToggle.addEventListener('click', () => {
        const isDark = document.documentElement.dataset.theme !== 'dark';
        localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
        setTheme(isDark);
    });

    let transactions = loadTransactions();
    const nameInput = form.querySelector('#transaction-name');
    const amountInput = form.querySelector('#transaction-amount');
    const categoryInput = form.querySelector('#transaction-category');
    const amountWrapper = form.querySelector('.currency-input');

    nameInput.addEventListener('input', () => {
        nameInput.classList.remove('input-error');
    });

    amountInput.addEventListener('input', () => {
        amountWrapper.classList.remove('input-error');
    });

    categoryInput.addEventListener('change', () => {
        categoryInput.classList.remove('input-error');
    });

    searchInput.addEventListener('input', () => {
        renderTransactions();
    });

    const updateSummary = () => {
        const income = getTotal(transactions, 'income');
        const expense = getTotal(transactions, 'expense');

        const balance = income - expense;
        renderSummaryAmount(balanceElement, balance);
        balanceElement.classList.toggle('negative', balance < 0);
        renderSummaryAmount(incomeElement, income);
        renderSummaryAmount(expenseElement, expense);
    };

    const renderTransactions = () => {
        searchGroup.hidden = transactions.length === 0;
        transactionList.replaceChildren();

        const searchTerm = searchInput.value.trim().toLowerCase();
        const filteredTransactions = transactions.filter((transaction) =>
            transaction.name.toLowerCase().includes(searchTerm) ||
            transaction.category.toLowerCase().includes(searchTerm) ||
            (transaction.category === 'income' ? 'pemasukan' : 'pengeluaran').includes(searchTerm) ||
            transaction.amount.toString().toLowerCase().includes(searchTerm)
        );

        if (transactions.length === 0) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'Belum ada transaksi.';
            transactionList.append(emptyState);
            return;
        }

        if (filteredTransactions.length === 0) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'Tidak ada transaksi yang cocok.';
            transactionList.append(emptyState);
            return;
        }

        [...filteredTransactions].reverse().forEach((transaction) => {
            const item = document.createElement('article');
            item.className = 'transaction-item';

            const details = document.createElement('div');
            details.className = 'transaction-details';

            const name = document.createElement('strong');
            name.textContent = transaction.name;

            const metadata = document.createElement('span');
            metadata.textContent = `${transaction.category === 'income' ? 'Pemasukan' : 'Pengeluaran'} • ${formatDate(transaction.createdAt)}`;

            const amount = document.createElement('strong');
            amount.className = `transaction-amount ${transaction.category}`;

            const amountSign = document.createElement('span');
            amountSign.className = 'transaction-sign';
            amountSign.textContent = transaction.category === 'income' ? '+' : '-';

            const amountValue = document.createElement('span');
            amountValue.className = 'transaction-value';
            amountValue.textContent = formatRupiah(transaction.amount);

            amount.append(amountSign, amountValue);

            const saveInlineChange = (changes) => {
                transactions = transactions.map((item) => (
                    item.id === transaction.id ? { ...item, ...changes } : item
                ));
                saveTransactions(transactions);
                updateSummary();
                renderTransactions();
            };

            const editName = () => {
                const input = document.createElement('input');
                input.className = 'transaction-edit-input transaction-edit-name';
                input.type = 'text';
                input.value = transaction.name;
                input.setAttribute('aria-label', 'Nama transaksi');
                name.replaceWith(input);
                input.focus();
                input.select();
                input.addEventListener('input', () => {
                    input.classList.remove('input-error');
                });

                const save = () => {
                    const value = input.value.trim();
                    if (!value) {
                        input.classList.add('input-error');
                        return;
                    }
                    saveInlineChange({ name: value });
                };
                input.addEventListener('blur', save);
                input.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') input.blur();
                    if (event.key === 'Escape') renderTransactions();
                });
            };

            const editAmount = () => {
                const input = document.createElement('input');
                input.className = `transaction-edit-input transaction-edit-amount ${transaction.category}`;
                input.type = 'number';
                input.min = '0';
                input.value = transaction.amount;
                input.setAttribute('aria-label', 'Jumlah transaksi');
                amount.replaceWith(input);
                input.focus();
                input.select();
                input.addEventListener('input', () => {
                    input.classList.remove('input-error');
                });

                const save = () => {
                    const value = Number(input.value);
                    if (!Number.isFinite(value) || value <= 0) {
                        input.classList.add('input-error');
                        return;
                    }
                    saveInlineChange({ amount: value });
                };
                input.addEventListener('blur', save);
                input.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') input.blur();
                    if (event.key === 'Escape') renderTransactions();
                });
            };

            const editCategory = () => {
                const select = document.createElement('select');
                select.className = 'transaction-edit-input transaction-edit-category';
                select.setAttribute('aria-label', 'Kategori transaksi');
                [
                    ['income', 'Pemasukan'],
                    ['expense', 'Pengeluaran']
                ].forEach(([value, label]) => {
                    const option = document.createElement('option');
                    option.value = value;
                    option.textContent = label;
                    option.selected = value === transaction.category;
                    select.append(option);
                });
                metadata.replaceWith(select);
                select.focus();
                select.addEventListener('change', () => saveInlineChange({ category: select.value }));
                select.addEventListener('blur', renderTransactions);
            };

            name.addEventListener('click', editName);
            amount.addEventListener('click', editAmount);
            metadata.addEventListener('click', editCategory);

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'delete-button';
            deleteButton.textContent = 'Hapus';
            deleteButton.setAttribute('aria-label', `Hapus transaksi ${transaction.name}`);
            deleteButton.addEventListener('click', () => {
                transactions = transactions.filter((item) => item.id !== transaction.id);
                saveTransactions(transactions);
                updateSummary();
                renderTransactions();
            });

            details.append(name, metadata);
            item.append(details, amount, deleteButton);
            transactionList.append(item);
        });
    };

    form.addEventListener('submit', (event) => {
        event.preventDefault();

        const formData = new FormData(form);
        const name = String(formData.get('name') || '').trim();
        const amount = Number(formData.get('amount'));
        const category = String(formData.get('category') || '');

        if (!name || !Number.isFinite(amount) || amount <= 0) {
            nameInput.classList.toggle('input-error', !name);
            amountWrapper.classList.toggle('input-error', !Number.isFinite(amount) || amount <= 0);
            categoryInput.classList.toggle('input-error', !category);
            return;
        }

        nameInput.classList.remove('input-error');
        amountWrapper.classList.remove('input-error');
        categoryInput.classList.remove('input-error');

        transactions.push({
            id: createTransactionId(),
            name,
            amount,
            category,
            createdAt: new Date().toISOString()
        });

        saveTransactions(transactions);
        updateSummary();
        renderTransactions();
        form.reset();
        categoryInput.value = category;
    });

    updateSummary();
    renderTransactions();
});

function loadTransactions() {
    const savedTransactions = localStorage.getItem(TRANSACTIONS_KEY);

    if (!savedTransactions) {
        return [];
    }

    try {
        const transactions = JSON.parse(savedTransactions);
        return Array.isArray(transactions)
            ? transactions.map((transaction, index) => ({
                ...transaction,
                id: transaction.id || `${transaction.createdAt || 'transaction'}-${index}`
            }))
            : [];
    } catch (error) {
        return [];
    }
}

function saveTransactions(transactions) {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

function createTransactionId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getTotal(transactions, category) {
    return transactions
        .filter((transaction) => transaction.category === category)
        .reduce((total, transaction) => total + transaction.amount, 0);
}

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(amount);
}

function renderSummaryAmount(element, amount) {
    const parts = new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).formatToParts(amount);
    const currencyIndex = parts.findIndex((part) => part.type === 'currency');
    const numberIndex = parts.findIndex((part) => part.type === 'integer');
    const leadingText = parts.slice(0, currencyIndex).map((part) => part.value).join('');
    const currencyText = parts[currencyIndex].value +
        parts.slice(currencyIndex + 1, numberIndex).map((part) => part.value).join('');
    const numberText = parts.slice(numberIndex).map((part) => part.value).join('');

    const content = [];
    if (leadingText) {
        const sign = document.createElement('span');
        sign.textContent = leadingText;
        content.push(sign);
    }

    const currency = document.createElement('span');
    currency.className = 'summary-currency';
    currency.textContent = currencyText;

    const value = document.createElement('span');
    value.className = 'summary-value';
    value.textContent = numberText;
    content.push(currency, value);

    element.replaceChildren(...content);
}

function formatDate(date) {
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(new Date(date));
}