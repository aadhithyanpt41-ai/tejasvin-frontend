import os
import re

STANDARD_MENU = """
    <!-- ── MOBILE MENU DRAWER ── -->
    <div class="menu-drawer gradient color-scheme-3" id="menuDrawer">
        <div class="menu-drawer__inner-container">
            <div class="menu-drawer__navigation-container">
                <nav class="menu-drawer__navigation">
                    <ul class="menu-drawer__menu list-menu" role="list">
                        <li><a href="/" class="menu-drawer__menu-item list-menu__item link">Home</a></li>
                        <li><a href="/catalog/" class="menu-drawer__menu-item list-menu__item link">Catalog</a></li>
                        <li><a href="/contact-us/" class="menu-drawer__menu-item list-menu__item link">Contact Us</a></li>
                        <li><a href="/shipping-policy/" class="menu-drawer__menu-item list-menu__item link">Shipping Policy</a></li>
                        <li><a href="/privacy-policy/" class="menu-drawer__menu-item list-menu__item link">Privacy Policy</a></li>
                        <li><a href="/terms-of-service/" class="menu-drawer__menu-item list-menu__item link">Terms of Service</a></li>
                        <li><a href="/refund-policy/" class="menu-drawer__menu-item list-menu__item link">Refund Policy</a></li>
                        <li><a href="/orders/" class="menu-drawer__menu-item list-menu__item link">My Orders</a></li>
                    </ul>
                </nav>
            </div>
        </div>
    </div>
    <div class="menu-drawer-overlay" id="menuOverlay"></div>
"""

def fix_html_file(filepath):
    print(f"Processing {filepath}...")
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original_content = content

    # 1. Fix Math.random()
    content = content.replace('Math.floor(random() *', 'Math.floor(Math.random() *')
    
    # 2. Aggressively remove existing menu elements
    # Remove by ID
    content = re.sub(r'<!--.*?MOBILE MENU.*?-->', '', content, flags=re.DOTALL | re.IGNORECASE)
    
    # Remove menuDrawer and its content
    # We'll use a balancing act or just a very greedy match if we know the structure
    # Since we're re-injecting, we can be quite aggressive if we find id="menuDrawer"
    content = re.sub(r'<div[^>]*id="menuDrawer".*?</div>\s*</div>\s*</div>', '', content, flags=re.DOTALL)
    content = re.sub(r'<div[^>]*id="menuDrawer".*?</div>\s*</div>', '', content, flags=re.DOTALL)
    content = re.sub(r'<div[^>]*id="menuDrawer".*?</div>', '', content, flags=re.DOTALL)
    
    # Remove menuOverlay
    content = re.sub(r'<div[^>]*id="menuOverlay"[^>]*></div>', '', content)
    
    # 3. Find end of header-wrapper
    # It usually starts with <div class="header-wrapper..." and ends with a </div> after </header>
    match = re.search(r'(<div[^>]*class="header-wrapper".*?</header>)\s*</div>', content, re.DOTALL)
    if match:
        wrapper_block = match.group(1)
        wrapper_full = match.group(0)
        
        # We want to replace the whole match with (block + </div> + STANDARD_MENU)
        new_header_wrapper = wrapper_block + "\n    </div>"
        
        # Replace the first occurrence
        content = content.replace(wrapper_full, new_header_wrapper + STANDARD_MENU)
        
        if content != original_content:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"  Fixed {filepath}")
            return True
    else:
        print(f"  Header wrapper pattern not found in {filepath}")
    
    return False

def main():
    skip_files = ['index.html']
    count = 0
    for root, dirs, files in os.walk('.'):
        if '.git' in root or '.antigravity' in root: continue
        for file in files:
            if file.endswith('.html') and file not in skip_files:
                if fix_html_file(os.path.join(root, file)):
                    count += 1
    print(f"Total files fixed: {count}")

if __name__ == "__main__":
    main()
