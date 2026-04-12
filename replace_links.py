import os
import re

root_dir = r"c:\websites\Tejasvin"

replacements = {
    'href="styles.css"': 'href="/styles.css"',
    'src="cart.js"': 'src="/cart.js"',
    'src="script.js"': 'src="/script.js"',
    'href="index.html"': 'href="/"',
    'href="catalog.html"': 'href="/catalog/"',
    'href="checkout.html"': 'href="/checkout/"',
    'href="abhimanyu.html"': 'href="/products/abhimanyu/"',
    'href="bheeman.html"': 'href="/products/bheeman/"',
    'href="bhishma.html"': 'href="/products/bhishma/"',
    'href="calm.html"': 'href="/products/calm/"',
    'href="krishna.html"': 'href="/products/krishna/"',
    
    # Navigation replacements
    'href="#" class="header__menu-item link link--text"><span>Contact Us': 'href="/contact-us/" class="header__menu-item link link--text"><span>Contact Us',
    'href="#" class="header__menu-item link link--text"><span>Shipping Policy': 'href="/shipping-policy/" class="header__menu-item link link--text"><span>Shipping Policy',
    'href="#" class="header__menu-item link link--text"><span>Privacy Policy': 'href="/privacy-policy/" class="header__menu-item link link--text"><span>Privacy Policy',
    'href="#" class="header__menu-item link link--text"><span>Terms of Service': 'href="/terms-of-service/" class="header__menu-item link link--text"><span>Terms of Service',
    'href="#" class="header__menu-item link link--text"><span>Refund Policy': 'href="/refund-policy/" class="header__menu-item link link--text"><span>Refund Policy',
    
    'href="#" class="menu-drawer__menu-item list-menu__item link link--text">Contact Us': 'href="/contact-us/" class="menu-drawer__menu-item list-menu__item link link--text">Contact Us',
    'href="#" class="menu-drawer__menu-item list-menu__item link link--text">Shipping Policy': 'href="/shipping-policy/" class="menu-drawer__menu-item list-menu__item link link--text">Shipping Policy',
    'href="#" class="menu-drawer__menu-item list-menu__item link link--text">Privacy Policy': 'href="/privacy-policy/" class="menu-drawer__menu-item list-menu__item link link--text">Privacy Policy',
    'href="#" class="menu-drawer__menu-item list-menu__item link link--text">Terms of Service': 'href="/terms-of-service/" class="menu-drawer__menu-item list-menu__item link link--text">Terms of Service',
    'href="#" class="menu-drawer__menu-item list-menu__item link link--text">Refund Policy': 'href="/refund-policy/" class="menu-drawer__menu-item list-menu__item link link--text">Refund Policy',

    'href="#" class="link link--text list-menu__item list-menu__item--link">Terms of Service': 'href="/terms-of-service/" class="link link--text list-menu__item list-menu__item--link">Terms of Service',
    'href="#" class="link link--text list-menu__item list-menu__item--link">Privacy Policy': 'href="/privacy-policy/" class="link link--text list-menu__item list-menu__item--link">Privacy Policy',
    'href="#" class="link link--text list-menu__item list-menu__item--link">Shipping Policy': 'href="/shipping-policy/" class="link link--text list-menu__item list-menu__item--link">Shipping Policy',
    'href="#" class="link link--text list-menu__item list-menu__item--link">Refund Policy': 'href="/refund-policy/" class="link link--text list-menu__item list-menu__item--link">Refund Policy',
    'href="#" class="link link--text list-menu__item list-menu__item--link">Contact Information': 'href="/contact-us/" class="link link--text list-menu__item list-menu__item--link">Contact Information',

    '<a href="#">Privacy policy</a>': '<a href="/privacy-policy/">Privacy policy</a>',
    '<a href="#">Refund policy</a>': '<a href="/refund-policy/">Refund policy</a>',
    '<a href="#">Shipping policy</a>': '<a href="/shipping-policy/">Shipping policy</a>',
    '<a href="#">Terms of service</a>': '<a href="/terms-of-service/">Terms of service</a>',
    '<a href="#">Contact information</a>': '<a href="/contact-us/">Contact information</a>',
}

for root, dirs, files in os.walk(root_dir):
    if "backend" in root: continue
    for file in files:
        if file.endswith(".html"):
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            
            for k, v in replacements.items():
                content = content.replace(k, v)
                
            with open(path, "w", encoding="utf-8") as f:
                f.write(content)
print("Updated HTML files.")
