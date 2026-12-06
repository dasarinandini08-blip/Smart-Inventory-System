<div align="center">

# 📦 Smart Inventory Management System

**Track stock, manage sales and purchases, and predict what runs out next.**

</div>

---

## 📖 About

Smart Inventory is a full-stack web app that brings products, stock, sales, purchases, suppliers and customers into one place. Its AI insights analyze past sales to predict which products will run out soon and when to restock.

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🔐 | **Authentication** | Secure user registration and login |
| 📊 | **Dashboard & Analytics** | Charts and statistics for a quick view of your business |
| 📦 | **Products & Categories** | Add, edit, delete and search products |
| 🏬 | **Inventory Tracking** | Real-time stock levels with low-stock alerts |
| 💰 | **Sales** | Record and track sales |
| 🛒 | **Purchases** | Record stock purchases from suppliers |
| 🚚 | **Suppliers & Customers** | Manage supplier and customer details |
| 📄 | **Reports** | Generate and export inventory reports |
| 🤖 | **AI Insights** | Predicts stock-outs and recommends restock timing |

## 🤖 How the AI Works

1. Reads past sales and stock movement data
2. Calculates the average daily usage of each product
3. Estimates how many days of stock are left
4. Flags at-risk products and suggests when to restock

## 📁 Project Structure

```
SmartInventory/
├── backend/
│   ├── ai/            # AI restock prediction
│   ├── models/        # Database models
│   ├── routes/        # API endpoints
│   └── utils/         # Helper functions
├── data/              # Sample sales data
└── frontend/
    ├── public/
    └── src/
        ├── components/
        ├── context/
        ├── hooks/
        ├── pages/
        └── utils/
```

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/smart-inventory-system.git
cd smart-inventory-system
```

### 2. Run the backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Create a `.env` file in `backend/` with your database details and secret keys.

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173/** in your browser.

## 🔮 Future Improvements

- Email alerts for low stock
- Barcode scanning
- Multi-user roles and permissions
- Exporting reports as PDF

## 👩‍💻 Author

**Nandini**
[GitHub](https://github.com/dasarinandini08-blip) · [LinkedIn](https://linkedin.com/in/nandini-dasari-475983355)

---

<div align="center">⭐ If you like this project, give it a star!</div>
