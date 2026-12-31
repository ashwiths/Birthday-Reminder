import Navbar from "../components/Navbar.jsx";
import PricingSection from "../components/PricingSection.jsx";

function PaymentPage() {
  return (
    <div className="min-h-screen w-full bg-[#f8f6f3] text-[#0A0A0A] flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <PricingSection standalone />
      </main>
    </div>
  );
}

export default PaymentPage;
