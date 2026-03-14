document.addEventListener('DOMContentLoaded', () => {
    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileNav = document.getElementById('mobileNav');
    const menuIcon = mobileMenuBtn.querySelector('i');

    mobileMenuBtn.addEventListener('click', () => {
        mobileNav.classList.toggle('active');
        
        // Toggle icon between bars and times (close)
        if (mobileNav.classList.contains('active')) {
            menuIcon.classList.remove('fa-bars');
            menuIcon.classList.add('fa-times');
        } else {
            menuIcon.classList.remove('fa-times');
            menuIcon.classList.add('fa-bars');
        }
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.header') && mobileNav.classList.contains('active')) {
            mobileNav.classList.remove('active');
            menuIcon.classList.remove('fa-times');
            menuIcon.classList.add('fa-bars');
        }
    });

    // Simple newsletter submission prevent default
    const newsletterForm = document.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = newsletterForm.querySelector('input[type="email"]');
            if (emailInput.value) {
                alert(`Thank you for subscribing with ${emailInput.value}! (Simulation)`);
                emailInput.value = '';
            }
        });
    }

    // Header scroll effect
    const header = document.querySelector('.header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.backgroundColor = 'rgba(18, 18, 18, 1)';
            header.style.boxShadow = '0 4px 10px rgba(0, 0, 0, 0.5)';
        } else {
            header.style.backgroundColor = 'rgba(18, 18, 18, 0.95)';
            header.style.boxShadow = 'none';
        }
    });
    
    // Smooth reveal for product cards on scroll
    const observedElements = document.querySelectorAll('.product-card, .about-content p');
    
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    // Set initial state for animation
    observedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
        observer.observe(el);
    });

    // --- E-Commerce Logic ---

    // Initialize Cart
    let cart = JSON.parse(localStorage.getItem('tejasvin_cart')) || [];
    updateCartBadge();

    // -- Product Page Logic --
    
    // Quantity Selector
    const qtyInput = document.getElementById('quantity');
    if (qtyInput) {
        document.querySelector('.qty-btn.minus').addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val > 1) qtyInput.value = val - 1;
        });
        document.querySelector('.qty-btn.plus').addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            qtyInput.value = val + 1;
        });
    }

    // Add to Cart Logic
    const addToCartForm = document.getElementById('addToCartForm');
    if (addToCartForm) {
        const addToCartBtn = document.getElementById('addToCartBtn');
        
        const handleAddToCart = (e, redirect = false) => {
            e.preventDefault();
            
            const sizeInput = addToCartForm.querySelector('input[name="size"]:checked');
            if (!sizeInput) {
                alert('Please select a size before adding to cart.');
                return;
            }

            const productName = document.getElementById('productName').value;
            const productPrice = parseFloat(document.getElementById('productPrice').value);
            const quantity = parseInt(document.getElementById('quantity').value);
            const size = sizeInput.value;

            // Check if item exists in cart
            const existingItemIndex = cart.findIndex(item => item.name === productName && item.size === size);
            
            if (existingItemIndex > -1) {
                cart[existingItemIndex].quantity += quantity;
            } else {
                cart.push({
                    name: productName,
                    price: productPrice,
                    quantity: quantity,
                    size: size
                });
            }

            localStorage.setItem('tejasvin_cart', JSON.stringify(cart));
            updateCartBadge();

            if (redirect) {
                window.location.href = 'checkout.html';
            } else {
                // Change button text temporarily to show success
                const originalText = addToCartBtn.innerText;
                addToCartBtn.innerText = 'Added to Cart!';
                addToCartBtn.style.backgroundColor = 'var(--color-text)';
                addToCartBtn.style.color = 'var(--color-bg)';
                
                setTimeout(() => {
                    addToCartBtn.innerText = originalText;
                    addToCartBtn.style.backgroundColor = '';
                    addToCartBtn.style.color = '';
                }, 2000);
            }
        };

        addToCartBtn.addEventListener('click', (e) => handleAddToCart(e, false));
        addToCartForm.addEventListener('submit', (e) => handleAddToCart(e, true));
    }

    // -- Checkout Page Logic --
    if (document.body.classList.contains('checkout-page')) {
        renderCheckoutSummary();

        // Payment Method Toggle
        const paymentMethods = document.querySelectorAll('.payment-method');
        const cardForm = document.getElementById('cardForm');

        paymentMethods.forEach(method => {
            method.addEventListener('click', function() {
                // Remove selected class from all
                paymentMethods.forEach(m => m.classList.remove('selected'));
                this.classList.add('selected');
                
                // Show/hide card form
                const radioId = this.querySelector('input[type="radio"]');
                radioId.checked = true;
                
                if (radioId.value === 'card') {
                    cardForm.style.display = 'flex';
                } else {
                    cardForm.style.display = 'none';
                }
            });
        });

        // Mobile Summary Toggle
        const toggleBtn = document.getElementById('toggleSummaryBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const content = document.getElementById('summaryContent');
                const icon = toggleBtn.querySelector('i');
                if (content.style.display === 'none' || content.style.display === '') {
                    content.style.display = 'block';
                    icon.classList.remove('fa-chevron-down');
                    icon.classList.add('fa-chevron-up');
                } else {
                    content.style.display = 'none';
                    icon.classList.remove('fa-chevron-up');
                    icon.classList.add('fa-chevron-down');
                }
            });
        }

        // Mock Payment Flow
        const payNowBtn = document.getElementById('payNowBtn');
        if (payNowBtn) {
            payNowBtn.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Basic validation
                const requiredInputs = document.querySelectorAll('.checkout-form-column input[required]');
                let isValid = true;
                
                requiredInputs.forEach(input => {
                    if (!input.value) isValid = false;
                });

                if (!isValid) {
                    alert('Please fill out all required shipping fields.');
                    return;
                }

                if (cart.length === 0) {
                    alert('Your cart is empty. Please add items before checking out.');
                    return;
                }

                // Show Modal
                const modal = document.getElementById('paymentModal');
                const loader = document.getElementById('paymentLoader');
                const successMark = document.getElementById('paymentSuccessMark');
                const statusText = document.getElementById('paymentStatusText');
                const subText = document.getElementById('paymentSubText');
                const returnBtn = document.getElementById('returnHomeBtn');

                modal.style.display = 'flex';
                
                // Simulate processing delay
                setTimeout(() => {
                    loader.classList.add('hidden');
                    successMark.classList.remove('hidden');
                    statusText.innerText = 'Payment Successful!';
                    statusText.style.color = '#28a745';
                    subText.innerText = 'Thank you for your order. A confirmation email has been sent.';
                    returnBtn.classList.remove('hidden');
                    
                    // Clear cart upon successful "payment"
                    localStorage.removeItem('tejasvin_cart');
                    cart = [];
                    updateCartBadge();
                }, 3000);
            });
        }
    }

    // Helper Functions
    function updateCartBadge() {
        const cartBadge = document.getElementById('cartBadge');
        if (cartBadge) {
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
            cartBadge.innerText = totalItems;
        }
    }

    function renderCheckoutSummary() {
        // Shared rendering logic for both Drawer and Checkout page
        const checkoutContainer = document.getElementById('checkoutItemsContainer');
        const checkoutSubtotalEl = document.getElementById('checkoutSubtotal');
        const checkoutTotalEl = document.getElementById('checkoutTotal');
        
        const drawerContainer = document.getElementById('cartDrawerBody');
        const drawerSubtotalEl = document.getElementById('cartDrawerSubtotal');

        let subtotal = 0;
        let htmlContent = '';

        if (cart.length === 0) {
            htmlContent = '<div class="empty-cart-msg">Your cart is empty.</div>';
        } else {
            cart.forEach((item, index) => {
                const itemTotal = item.price * item.quantity;
                subtotal += itemTotal;
                
                htmlContent += `
                    <div class="cart-item-row">
                        <div class="item-details">
                            <span class="item-name">${item.name}</span>
                            <span class="item-size">${item.size} / Qty: ${item.quantity}</span>
                            <button class="cart-item-remove" data-index="${index}">Remove</button>
                        </div>
                        <div class="item-price">Rs. ${itemTotal.toFixed(2)}</div>
                    </div>
                `;
            });
        }

        // Apply to Checkout if elements exist
        if (checkoutContainer && checkoutSubtotalEl && checkoutTotalEl) {
            checkoutContainer.innerHTML = htmlContent;
            checkoutSubtotalEl.innerText = `Rs. ${subtotal.toFixed(2)}`;
            checkoutTotalEl.innerText = `Rs. ${subtotal.toFixed(2)}`;
        }

        // Apply to Drawer if elements exist
        if (drawerContainer && drawerSubtotalEl) {
            drawerContainer.innerHTML = htmlContent;
            drawerSubtotalEl.innerText = `Rs. ${subtotal.toFixed(2)}`;
            
            // Re-attach removal event listeners for drawer
            const removeBtns = drawerContainer.querySelectorAll('.cart-item-remove');
            removeBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(e.target.getAttribute('data-index'));
                    cart.splice(idx, 1);
                    localStorage.setItem('tejasvin_cart', JSON.stringify(cart));
                    updateCartBadge();
                    renderCheckoutSummary();
                });
            });
        }
    }

    // Call it initially on load to populate the drawer even on non-checkout pages
    renderCheckoutSummary();

    // -- Cart Drawer (Global) --
    const cartOverlay = document.getElementById('cartOverlay');
    const cartDrawer = document.getElementById('cartDrawer');
    const openCartBtn = document.getElementById('openCartBtn');
    const closeCartBtn = document.getElementById('cartCloseBtn');

    if (cartOverlay && cartDrawer && openCartBtn && closeCartBtn) {
        
        const toggleCart = (e) => {
            if (e) e.preventDefault();
            const isOpen = cartDrawer.classList.contains('active');
            
            if (isOpen) {
                cartDrawer.classList.remove('active');
                cartOverlay.classList.remove('active');
                document.body.style.overflow = ''; // Restore scrolling
            } else {
                renderCheckoutSummary(); // Ensure latest data
                cartDrawer.classList.add('active');
                cartOverlay.classList.add('active');
                document.body.style.overflow = 'hidden'; // Prevent background scrolling
            }
        };

        openCartBtn.addEventListener('click', toggleCart);
        closeCartBtn.addEventListener('click', toggleCart);
        cartOverlay.addEventListener('click', toggleCart);
    }
});

// Image Gallery function (Global scope so inline onclick works)
function updateMainImage(thumbElement) {
    const mainImg = document.getElementById('mainProductImage');
    if (!mainImg) return;
    
    // Update src
    mainImg.src = thumbElement.src;
    
    // Update active class
    document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active-thumb'));
    thumbElement.classList.add('active-thumb');
}
