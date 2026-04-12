import os
import re

folder = r'c:\websites\Tejasvin'
drawer_html = """
    <!-- ── MOBILE MENU DRAWER ── -->
    <div class="menu-drawer color-scheme-3" id="menuDrawer">
        <div class="menu-drawer__inner-container">
            <div class="menu-drawer__navigation-container">
                <nav class="menu-drawer__navigation">
                    <ul class="menu-drawer__menu list-menu" role="list">
                        <li><a href="/" class="menu-drawer__menu-item list-menu__item link">Home</a></li>
                        <li><a href="/catalog/" class="menu-drawer__menu-item list-menu__item link">Catalog</a></li>
                        <li><a href="https://orders.tejasvin.in" class="menu-drawer__menu-item list-menu__item link">My Orders</a></li>
                        <li><a href="/contact-us/" class="menu-drawer__menu-item list-menu__item link">Contact</a></li>
                    </ul>
                </nav>
                <div class="menu-drawer__utility-links">
                    <a href="https://orders.tejasvin.in" class="menu-drawer__account link focus-inset h5">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" class="icon icon-account" viewBox="0 0 18 19">
                            <path fill="currentColor" fill-rule="evenodd" d="M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m0 2c-3.31 0-7 1.67-7 5v1h14v-1c0-3.33-3.69-5-7-5" clip-rule="evenodd" />
                        </svg>
                        Log in
                    </a>
                </div>
            </div>
        </div>
    </div>
    <div class="menu-drawer-overlay" id="menuOverlay"></div>
"""

# HTML structure typically has `</header>` then a closing `</div>` for the wrapper.
# We want to insert the drawer immediately after the `.header-wrapper` div closes.
for root, dirs, files in os.walk(folder):
    for f in files:
        if f.endswith('.html') and f != 'index.html': # index is already done
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8') as file:
                content = file.read()
            
            if 'id="menuDrawer"' not in content:
                # Find the end of the header wrapper and insert the drawer
                content = re.sub(r'(</header>\s*</div>)', r'\1' + drawer_html, content)
                with open(path, 'w', encoding='utf-8') as file:
                    file.write(content)
                print(f'Added drawer to: {path}')
            else:
                print(f'Already has drawer: {path}')
print('Done!')
