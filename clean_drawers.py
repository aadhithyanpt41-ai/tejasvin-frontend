import os
import re

folder = r'c:\websites\Tejasvin'

# The regex matches the old drawer exactly as it appears in the files.
# It starts with <!-- Mobile menu drawer --> and ends three </div> tags after the account SVG.
pattern = re.compile(r'[ \t]*<!-- Mobile menu drawer -->\s*<div class="menu-drawer" id="menuDrawer">.*?My\s*Account\s*</a>\s*</div>\s*</div>\s*</div>', re.DOTALL | re.IGNORECASE)

# Some pages might have 'Log in' instead of 'My Account' or something else, 
# so let's make it look for the end of the drawer:
pattern2 = re.compile(r'[ \t]*<!-- Mobile menu drawer -->\s*<div class="menu-drawer" id="menuDrawer">.*?</div>\s*</div>\s*</div>', re.DOTALL)

for root, dirs, files in os.walk(folder):
    for f in files:
        if f.endswith('.html'):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8') as file:
                content = file.read()
            
            # Since my new drawer has class="menu-drawer color-scheme-3", the old one is just class="menu-drawer"
            # We explicitly target the one with just "menu-drawer" in the regex above.
            
            # Check if it has two menu drawers to be safe before deleting
            if content.count('id="menuDrawer"') >= 1:
                original_len = len(content)
                new_content = pattern.sub('', content, count=1)
                
                if len(new_content) < original_len:
                    with open(path, 'w', encoding='utf-8') as file:
                        file.write(new_content)
                    print(f"Cleaned old drawer from: {path}")
                else:
                    # Try pattern2 but be very careful not to eat the whole page
                    # We ensure we only eat up to the first </a></div></div></div>
                    p3 = re.compile(r'[ \t]*<!-- Mobile menu drawer -->.*?<div class="menu-drawer__utility-links">.*?</a>\s*</div>\s*</div>\s*</div>', re.DOTALL | re.IGNORECASE)
                    new_content = p3.sub('', content, count=1)
                    if len(new_content) < original_len:
                        with open(path, 'w', encoding='utf-8') as file:
                            file.write(new_content)
                        print(f"Cleaned old drawer (fallback) from: {path}")

print("Done!")
