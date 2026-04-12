// ===== TEJASVIN CART UTILITY =====
const CART_KEY = 'tejasvin_cart';

// !! Set this to your Render backend URL after deploying !!
// Example: 'https://tejasvin-backend.onrender.com'
const BACKEND_URL = 'https://tejasvin-costumers.onrender.com';

const Cart = {
    get() {
        try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
        catch { return []; }
    },
    save(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    },
    add(item) {
        const cart = this.get();
        const existing = cart.find(c => c.name === item.name && c.size === item.size);
        if (existing) {
            existing.qty = (existing.qty || 1) + 1;
        } else {
            cart.push({ ...item, qty: item.qty || 1 });
        }
        this.save(cart);
    },
    remove(index) {
        const cart = this.get();
        cart.splice(index, 1);
        this.save(cart);
    },
    clear() { localStorage.removeItem(CART_KEY); },
    totalPaise() {
        return this.get().reduce((sum, item) => sum + (item.price * 100 * (item.qty || 1)), 0);
    },
    totalRupees() {
        return this.get().reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);
    },
    count() {
        return this.get().reduce((sum, item) => sum + (item.qty || 1), 0);
    },
    // Remove stale items that were added before the price fix (price = 0 or missing)
    cleanupZeroPriceItems() {
        const cart = this.get();
        const cleaned = cart.filter(item => item.price && parseFloat(item.price) > 0);
        if (cleaned.length !== cart.length) {
            this.save(cleaned);
            return true; // items were removed
        }
        return false;
    }
};

// ===== RAZORPAY HELPER =====
// Uses backend to create a real Razorpay order_id, then opens the hosted checkout
async function openRazorpay({ amount, description, prefill = {}, onSuccess, onDismiss }) {
    let order_id = null;
    let key_id = 'rzp_live_SQyC58qDeK1rSB'; // fallback if backend unavailable

    // Step 1: Ask backend to create a Razorpay order
    try {
        const response = await fetch(`${BACKEND_URL}/create-order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                amount: amount, // in paise
                currency: 'INR',
                receipt: `receipt_${Date.now()}`,
                notes: { description }
            })
        });
        if (response.ok) {
            const data = await response.json();
            order_id = data.order_id;
            key_id = data.key_id || key_id;
        }
    } catch (err) {
        console.warn('Backend unavailable, proceeding without order_id:', err.message);
    }

    // Step 2: Open Razorpay checkout
    const options = {
        key: key_id,
        amount: amount,
        currency: 'INR',
        name: 'TEJASVIN',
        description: description || 'Cultural Apparel',
        image: '//tejasvin.in/cdn/shop/files/YOu.png?v=1771092151',
        prefill: {
            name: prefill.name || '',
            email: prefill.email || '',
            contact: prefill.contact || ''
        },
        notes: { description },
        theme: { color: '#c9a24d' },
        modal: {
            ondismiss: function () {
                if (typeof onDismiss === 'function') onDismiss();
            }
        },
        handler: async function (response) {
            // Step 3: Verify payment signature with backend
            try {
                if (order_id) {
                    const verify = await fetch(`${BACKEND_URL}/verify-payment`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_order_id: order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        })
                    });
                    const result = await verify.json();
                    if (!result.success) {
                        alert('Payment verification failed. Please contact support.');
                        return;
                    }
                }
            } catch (err) {
                console.warn('Could not verify payment server-side:', err.message);
            }

            // Step 4: Success callback
            if (typeof onSuccess === 'function') {
                onSuccess(response);
            } else {
                Cart.clear();
                window.location.href = 'index.html?payment=success';
            }
        }
    };

    if (order_id) options.order_id = order_id;

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
        alert('Payment failed: ' + response.error.description);
    });
    rzp.open();
}
