import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import DateFixPage from "./pages/DateFixPage.jsx";
import ContentPage from "./pages/ContentPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import SuccessPage from "./pages/SuccessPage.jsx";
import ReceiptPage from "./pages/ReceiptPage.jsx";
import PaymentPage from "./pages/PaymentPage.jsx";
import BillingPage from "./pages/BillingPage.jsx";
import MyRemindersPage from "./pages/MyRemindersPage.jsx";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/date-fix" element={<DateFixPage />} />
          <Route path="/content" element={<ContentPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/receipt" element={<ReceiptPage />} />
          <Route path="/pricing" element={<PaymentPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/reminders" element={<MyRemindersPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
