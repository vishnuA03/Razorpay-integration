import { useState } from 'react';
import { loadRazorpayScript } from './utils/loadRazorpay';
import type { RazorpayResponse } from './types/razorpay';
import './App.css';

function App() {
  const [loading, setLoading] = useState<boolean>(false);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);

  // Product details
  const product = {
    name: 'Sample Product',
    price: 500, // Price in Rupees
  };

  const handlePay = async () => {
    setLoading(true);
    setPaymentStatus(null);

    try {
      // 1. Load Razorpay script
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        alert('Failed to load Razorpay SDK');
        setLoading(false);
        return;
      }

      // 2. Create order on backend
      const res = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: product.price }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.message || 'Error creating order');
        setLoading(false);
        return;
      }

      // 3. Razorpay Options
      const options = {
        key: data.key_id,
        amount: data.order.amount,
        currency: data.order.currency,
        name: product.name,
        description: `Purchase ${product.name}`,
        order_id: data.order.id,
        handler: async (response: RazorpayResponse) => {
          // 4. Verify payment
          const verifyRes = await fetch('/api/payment/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            setPaymentStatus(`Payment Successful! Payment ID: ${response.razorpay_payment_id}`);
          } else {
            setPaymentStatus('Payment verification failed.');
          }
          setLoading(false);
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert(err.message || 'Payment failed');
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="product-card">
        <h2>{product.name}</h2>
        <p className="price">Price: ₹{product.price}</p>
        <button onClick={handlePay} disabled={loading} className="pay-button">
          {loading ? 'Processing...' : `Pay ₹${product.price}`}
        </button>
        {paymentStatus && <p className="status">{paymentStatus}</p>}
      </div>
    </div>
  );
}

export default App;
